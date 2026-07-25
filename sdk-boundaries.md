# Synbo 前端 SDK 边界说明

本文约定各前端 SDK / 引擎的职责，避免后续把 REST 客户端和 App 运行时混在一起。

## 总原则

- SDK = **契约型 REST（或协议）客户端**：typed API、DTO、错误归一化、token 注入。
- **不**把 Zustand store、导航、Keychain UI、扫码、签名弹窗放进 SDK。
- Auth 登录流的编排（自动重登、Keychain）留在 App；`@synbo/auth-sdk` 只提供 REST。
- Club 模块本阶段 **不抽 SDK**，维持 App 内 Repository。

## 包一览

| 名称 | 状态 | 职责 |
|---|---|---|
| `@synbo/blog-sdk` | 已落地（App 薄适配） | Vblog REST：`/blog-api/v1/*` |
| `@synbo/auth-sdk` | 已落地（App 经 `AuthSdkService` 适配） | Auth REST：会话 + 多地址 + 主页 |
| `@synbo/points-sdk` | 已落地（待 App 薄适配） | 用户积分账户与只读流水：`/points-api/v1/me*` |
| `@synbo/wallet-api-sdk` | 已落地（暂未对接 App） | Wallet REST：见下节 |
| `@synbo/bridge-sdk` | 已有（**dApp 侧**） | Wallet Bridge 出站：建会话 / 出码 / EIP-1193；另含 `open` 深链助手（不建桥） |
| `@synbo/doors-sdk` | 已落地（SynboDoors Web/Admin） | SynboDoor REST：由 `doors.openapi.json` 生成 |
| `@synbo/fundraising-sdk` | 已落地（Fundraising 前端） | Fundraising REST：由 `fundraising.openapi.yaml` 生成 |
| `@synbo/notification-sdk` | 已落地（待 App 薄适配） | 统一站内通知 REST |
| `@synbo/mcs-sdk` | 已落地 | MCS 公开接入 REST（扁平错误体；写接口需幂等键才重试） |
| `@synbo/news-sdk` | 已落地 | NEWS 公开 contents/feeds（契约 canonical：`news-sdk/openapi.public.yaml`） |
| App Bridge Receiver | 已落地（App 内） | 扫码/深链加入、`role=wallet`、解密请求 → 审批 |
| App 内置 Browser | 已有 | 注入 `window.ethereum`；深链 `synbowallet://open?url=`；**不走 Bridge** |
| club-sdk | **不动** | 继续用 App 内 ClubRepository |
| wallet-runtime / engine | App 内 | 见下节 |

## Wallet：必须拆成两层

| 名称 | 范围 | 形态 |
|---|---|---|
| **`@synbo/wallet-api-sdk`** | REST：`/wallet/config`、`/app/runtime-config`、dapp directory/permissions、app-updates | 独立前端 SDK |
| **wallet-runtime / engine**（App 内） | Keyring、RPC 余额、WalletConnect、签名 | **不叫 SDK**；继续留在 SynboWallet（如 `WalletEngine`） |

谁说「做 wallet sdk」，默认只指 **wallet-api-sdk**，不要把引擎层塞进 SDK 包。

## Token 共享

`@synbo/auth-sdk` 登录一次拿到的 JWT，可同时调用：

- Club API（App 内）
- `@synbo/blog-sdk`
- `@synbo/wallet-api-sdk`（需鉴权的接口）
- `@synbo/points-sdk`

共享登录态，不共享业务数据。签发服务：product001 上为 `https://auth.synbo.ai`。

## 包路径

```text
FrontApp/sdk/blog-sdk          → @synbo/blog-sdk
FrontApp/sdk/auth-sdk          → @synbo/auth-sdk
FrontApp/sdk/points-sdk        → @synbo/points-sdk
FrontApp/sdk/notification-sdk  → @synbo/notification-sdk
FrontApp/sdk/wallet-api-sdk    → @synbo/wallet-api-sdk
FrontApp/sdk/bridge-sdk        → @synbo/bridge-sdk
FrontApp/sdk/doors-sdk         → @synbo/doors-sdk
FrontApp/sdk/fundraising-sdk   → @synbo/fundraising-sdk
FrontApp/sdk/mcs-sdk           → @synbo/mcs-sdk
FrontApp/sdk/news-sdk          → @synbo/news-sdk
```
## 对接状态

| 包 | SynboWallet |
|---|---|
| blog-sdk | 已依赖 + `BlogApiService` 薄适配 |
| auth-sdk | 已依赖 + `AuthSdkService`（错误类转换后交给 `AuthController`） |
| points-sdk | 已创建；宿主注入共享 JWT，不包含管理和事件写入接口 |
| wallet-api-sdk | **暂未对接**（App 仍用各 `*ApiService` / `UpdateService`） |
| bridge-sdk | **不要**装进 App；dApp 专用（外部浏览器） |
| Bridge Receiver | App 内 `features/bridge`：扫码 / `synbo://bridge` 深链 → 现有审批流 |
| 内置 Browser | App 内注入 provider；`/open` 深链；选型见 `DAPP_WALLET_CONNECTION.md` |

## product001 端点

公开域名与环境变量见 [product001-services.md](./product001-services.md)。运维主机 / Docker / 密钥见仓库外 `pem/运维.md`（勿提交）。
