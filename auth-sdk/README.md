# @synbo/auth-sdk

Synbo **钱包登录 / 会话** REST 客户端（product001）。

- 零运行时依赖（仅全局 `fetch`）
- **不包含**：Keychain、签名 UI、Zustand、自动重登编排（属 App `AuthController` / wallet-runtime）
- 签发的 JWT 可给 Club、`@synbo/blog-sdk`、`@synbo/wallet-api-sdk` 等共享

版本：`0.2.0` · 边界总览：[sdk-boundaries.md](../sdk-boundaries.md)

OpenAPI 契约：[auth.openapi.json](<../../../Backend Web/contracts/auth.openapi.json>)

---

## product001 服务端点

对应运维清单：`pem/运维.md`（product_club_1）。完整 SDK 端点表见 [product001-services.md](../product001-services.md)。

| 项 | 值 |
| --- | --- |
| 环境变量 | `SYNBO_AUTH_API_BASE_URL` |
| 生产 Base URL | `https://auth.synbo.ai` |
| Docker 容器 | `backendweb-auth-server-1` → 主机 `18086` |
| Nginx | `auth.synbo.ai` → `127.0.0.1:18086` |
| 本地直连 | `http://127.0.0.1:18086` |
| 产品标记 | `SYNBO_PRODUCT_ID=product001` |

鉴权说明：本服务**签发** App JWT；其它业务 API 用同一 token 校验。管理后台 Cookie（`club-m` / `blog-m`）与本 SDK 无关。

密钥、SSH、Admin 密码等**只**写在 `pem/运维.md`，勿写入业务仓库或对外文档。

---

## 安装

```bash
# 仓库内（SynboWallet 已配置）
# package.json:
#   "@synbo/auth-sdk": "file:../sdk/auth-sdk"
npm install
```

Metro 需把 `FrontApp/sdk/auth-sdk` 加入 `watchFolders`（App 已配）。

---

## 快速开始

```ts
import {createAuthSdk, AuthApiError} from '@synbo/auth-sdk';

const auth = createAuthSdk({
  baseUrl: 'https://auth.synbo.ai', // 本地: http://127.0.0.1:18086
  // 原生应用建议设置；浏览器来源由服务端根据 Origin 自动推导。
  clientSource: {clientId: 'synbo-wallet', platform: 'ios', rootDomain: 'synbo.ai'},
});

const challenge = await auth.getWalletChallenge(address);
const signature = await wallet.signMessage(challenge.message); // host-owned
const session = await auth.verifyWalletSignature({
  address,
  message: challenge.message,
  nonce: challenge.nonce,
  signature,
});

// session.accessToken → 注入 blog / club / wallet 等客户端
const me = await auth.getMe(session.accessToken);
```

配置项：`baseUrl`（必填）、`timeoutMs`（默认 15s）、`retries`（默认 1）、`clientSource`（原生/应用来源，可选）。

浏览器前端无需手工填写来源。Auth-server 会从真实 HTTP `Origin` 推导 `clientId`，支持 `*.synbo.ai`、`*.synbo.io`、`*.synbo.xyz`，调用方传入的浏览器 `clientId` 不能覆盖该结果。SDK 不会尝试设置浏览器禁止修改的 `Origin` Header。

Access Token 从 HS256 无感升级到 Ed25519 不改变 SDK 接口、Header 或存储方式。
旧 HS256 Token 在兼容窗口内继续使用，新登录或 refresh 自动获得 Ed25519 Token；
兼容窗口由后端统一的 `JWT_LEGACY_HS256_ACCEPT_UNTIL` 截止，前端无需增加任何操作；
前端不解析签名算法，也不要求用户重新签名或重新登录。

原生应用还可以在 `clientSource` 中无感提供 `deviceId`、`deviceModel` 和
`appVersion`。三者均为可选项，不会增加登录步骤；`deviceId` 应使用随机的
安装级 ID，不能使用 IMEI、MAC 等硬件标识。Auth-server 只保存其哈希结果，
用于新设备与异常区位统计。

登录与刷新会把这些可选字段放在 HTTPS JSON body 中。SDK 不会把原始 `deviceId`、
机型或版本重复放入 Header；已认证请求只使用允许跨域的
`X-Synbo-Client-Id`、`X-Synbo-Platform` 做非安全性的活动来源统计。

---

## API 一览

### 会话（登录主路径）

| 方法 | HTTP | 说明 |
| --- | --- | --- |
| `getWalletChallenge(address)` | `POST /auth/wallet/challenge` | 取待签 message + nonce |
| `verifyWalletSignature(input)` | `POST /auth/wallet/verify` | 验签 → `AuthSession` |
| `refreshSession(refreshToken)` | `POST /auth/refresh` | 刷新 access / refresh |
| `logout(refreshToken, accessToken?)` / `logout(undefined, accessToken)` | `POST /auth/logout` | 至少提供一种凭证；支持 access 过期后仅用 refresh 注销 |
| `getMe(accessToken)` | `GET /auth/me` | 当前用户 + profile |
| `updateProfile(patch, accessToken)` | `PATCH /auth/profile` | 更新基础资料 |
| `upsertDevice(input, accessToken)` | `POST /auth/devices` | 注册或刷新设备 |

### 多地址（需 accessToken）

| 方法 | HTTP |
| --- | --- |
| `listAddresses(accessToken)` | `GET /auth/addresses` |
| `getLinkChallenge(address, accessToken)` | `POST /auth/addresses/challenge` |
| `linkAddress(input, accessToken)` | `POST /auth/addresses` |
| `unlinkAddress(address, accessToken)` | `DELETE /auth/addresses/:address` |
| `setPrimaryAddress(address, accessToken)` | `PUT /auth/addresses/:address/primary` |

### 主页

| 方法 | HTTP |
| --- | --- |
| `getHomepage(accessToken)` | `GET /auth/homepage` |
| `updateHomepage(patch, accessToken)` | `PATCH /auth/homepage` |
| `getPublicHomepage(userIdOrHandle)` | `GET /auth/users/:key/homepage`（可无 token） |

清除主页 handle 时传入空字符串：`updateHomepage({handle: ''}, accessToken)`；不使用 `null`。

---

## 错误

抛出 `AuthApiError`，`code` 为：

| code | 典型场景 |
| --- | --- |
| `AUTH_CHALLENGE_EXPIRED` | challenge 过期 |
| `AUTH_SIGNATURE_INVALID` | 签名无效 / 400·422 |
| `AUTH_REFRESH_EXPIRED` | refresh 失效 / 401 |
| `AUTH_ACCOUNT_MISMATCH` | 账号不匹配 / 403 |
| `AUTH_NETWORK_ERROR` | 超时、中断、网络失败 |
| `AUTH_SERVER_ERROR` | 5xx 或其它服务端错误 |
| `AUTH_BACKEND_NOT_CONFIGURED` | 后端未配置 |
| `AUTH_ADDRESS_IN_USE` / `AUTH_ADDRESS_CONSTRAINT` | 地址已被使用或违反主地址约束 |
| `AUTH_HOMEPAGE_NOT_FOUND` / `AUTH_HOMEPAGE_PRIVATE` | 主页不存在或不可见 |
| `AUTH_HOMEPAGE_HANDLE_TAKEN` | 主页 handle 已占用 |
| `VALIDATION_ERROR` | Profile、Device 或 Homepage 参数不合法 |

可用 `isAuthErrorCode` / `toAuthApiError` 做归一化。

---

## App 集成（SynboWallet）

已接入：`src/features/auth/services/AuthSdkService.ts`  
`authRuntime` 用本 SDK 替代原手写 `AuthHttpService`；`baseUrl` 取 `SYNBO_AUTH_API_BASE_URL`（缺省回落主网关）。

**适配层必守**：SDK 的 `AuthApiError` 与 App 侧同名类不是同一个构造函数。`AuthController` 用 App 侧类做 `instanceof`，因此必须经 `AuthSdkService` 转换后再抛出（错误码原样透传）。**不要**在 App 业务里直接 `catch` SDK 错误类。

App 适配层当前只暴露会话五接口；addresses / homepage 可直接对本包调用，或后续扩适配层。

构建示例：

- Android：`SynboWallet/android/release.properties.example`
- iOS：`SynboWallet/ios/SynboWallet/SynboConfig.local.xcconfig.example`

---

## 边界

| 属于本 SDK | 不属于本 SDK |
| --- | --- |
| Auth REST + DTO + `AuthApiError` | 钱包签名、Keychain、登录编排 |
| 多地址 / 主页 REST | Club / Blog / IM 业务 |
| | UI / Store / 导航 |

与 blog 配合：用本包拿到 `accessToken`，交给 `createBlogSdk({ getAccessToken })`。
