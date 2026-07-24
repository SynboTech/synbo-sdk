# @synbo/bridge-sdk

第三方 dApp / **App A** 连接 **SynboWallet（钱包 A）** 的前端 SDK（product001）。

- **主能力**：Wallet Bridge（外置浏览器 ↔ 钱包 App，端到端加密中继）
- **附带**：钱包品牌元数据、深链助手、注入检测
- **零运行时依赖**（WebCrypto + WebSocket）
- **不要**装进 SynboWallet 当 Receiver（App 入站在 `features/bridge`）

版本：`0.2.0` · 边界：[sdk-boundaries.md](../sdk-boundaries.md) · 选型：[DAPP_WALLET_CONNECTION.md](../DAPP_WALLET_CONNECTION.md)
协议细节：`Backend Web/docs/WALLET_BRIDGE_GUIDE.md`

---

## product001 服务端点

对应运维清单：`pem/运维.md`（product_club_1）。完整 SDK 端点表见 [product001-services.md](../product001-services.md)。

| 项 | 值 |
| --- | --- |
| 环境变量（App / 宿主） | `SYNBO_BRIDGE_API_BASE_URL` |
| 生产 Base URL | `https://bridge.synbo.ai` |
| Docker 容器 | `backendweb-bridge-server-1` → 主机 `18087` |
| Nginx | `bridge.synbo.ai` → `127.0.0.1:18087` |
| 本地直连 | `http://127.0.0.1:18087` |
| HTTP 建会话 | `POST /bridge-api/v1/sessions` |
| WebSocket（dApp） | `ws(s)://{host}/bridge-api/v1/ws?sid=&role=dapp&token=` |
| 产品标记 | `SYNBO_PRODUCT_ID=product001` |

`SynboBridge({ baseUrl })` 填**域名根**（如 `https://bridge.synbo.ai`），不要带 `/bridge-api`。SDK 会把 `https` 换成 `wss` 连 WS。

钱包侧上桥需要 **App JWT**（与 `@synbo/auth-sdk` 同一会话）；dApp 侧建会话本身不带 JWT，但 Origin 须在 Synbo dApp 目录 `enabled=TRUE`。密钥与主机信息只在 `pem/运维.md`。

---

## 安装

```bash
npm i @synbo/bridge-sdk
# 或仓库内 file: 依赖指向 FrontApp/sdk/bridge-sdk
```

发布内容：`dist/` + `assets/`（需先 `npm run build`）。

---

## 多种连接方式（先选型）

| # | 方式 | 典型场景 | 用本 SDK？ |
|---|------|----------|------------|
| 1 | **Wallet Bridge** | 外置浏览器 / 桌面站 → 扫码或深链进钱包 | **要**（`createSession`） |
| 2 | **WalletConnect** | WC Modal → 深链进钱包 | 深链助手即可；WC 协议用官方 SDK |
| 3 | **注入 `window.ethereum`** | 页面已在钱包内置 Browser | **不要建桥**；`isSynboWalletInjected()` |
| 4 | **`open` 深链** | 「用 SynboWallet 打开网站」 | 只用 `buildOpenInWalletUrl`（**不是**跨 App 签名通道） |

- **跨 App 签名/授权** → Bridge 或 WalletConnect  
- **在钱包内部打开网页** → `open` / 注入 ethereum

```ts
import {
  isSynboWalletInjected,
  buildOpenInWalletUrl,
  SynboBridge,
  BridgeProvider,
  buildWalletConnectDeepLink,
} from '@synbo/bridge-sdk';

if (isSynboWalletInjected()) {
  await window.ethereum!.request!({method: 'eth_requestAccounts'});
} else {
  // 方式 1：Bridge；方式 2：WC 深链；方式 4：buildOpenInWalletUrl
}
```

---

## 方式 1：Wallet Bridge（主路径）

```ts
import {
  SynboBridge,
  BridgeProvider,
  BridgeRequestError,
  buildBridgeLaunchUrl,
} from '@synbo/bridge-sdk';

const bridge = new SynboBridge({
  baseUrl: 'https://bridge.synbo.ai', // 本地: http://127.0.0.1:18087
  // scheme?: 'synbo'（配对 URI 默认）
  // requestTimeoutMs?: 5 * 60 * 1000
});
const session = await bridge.createSession();

renderQRCode(session.uri); // synbo://bridge?sid=...&key=...
// 移动端：location.href = buildBridgeLaunchUrl(session.uri, {universal: true});

session.on('wallet_connected', async () => {
  const provider = new BridgeProvider(session);
  const accounts = await provider.request({method: 'eth_requestAccounts'});
});

session.on('session_expired', () => {
  // 默认约 20 分钟：重新 createSession
});
```

注意：

| 情况 | 行为 |
| --- | --- |
| Origin 未在 dApp 目录启用 | `403` / `BRIDGE_ORIGIN_NOT_ALLOWED` |
| 钱包离线 | `BridgeRequestError(4900)`，消息不排队 |
| 单次请求超时 | 默认 5 分钟，可调 `requestTimeoutMs` |
| 会话过期 | WS close `4001` → `session_expired` |

### 会话 API

| 符号 | 说明 |
| --- | --- |
| `SynboBridge.createSession()` | `POST /bridge-api/v1/sessions` → 生成 E2E key → 连 WS |
| `BridgeSession.uri` | 配对 URI（含 key，仅展示给用户） |
| `BridgeSession.request(method, params?)` | 加密请求，等钱包审批结果 |
| `BridgeSession.on` / `off` | 事件：`wallet_connected` / `wallet_disconnected` / `session_expired` / `session_closed` / `notification` |
| `BridgeSession.close()` | 主动关闭 |
| `BridgeProvider` | EIP-1193 风格包装（`request` / `on` / `removeListener`） |
| `BridgeRequestError(code, message)` | SDK / 钱包错误（如 `4900` 断连） |

钱包通过带 App JWT 的 HTTPS 会话身份接口读取 Bridge 按 Origin 固化的 dApp
身份；不得信任二维码或 Relay 控制帧自行携带的 Origin。Universal Link 中的
配对材料使用 Fragment，避免钱包未安装时进入 HTTP access log。服务端会拒绝
客户端伪造的保留 `bridge` 控制帧。

底层协议工具（一般不必直接用）：`encryptFrame` / `decryptFrame` / `generateSessionKey` / `buildPairingURI` / `parseControlFrame` 等。

---

## 方式 2：WalletConnect 深链

```ts
import {buildWalletConnectDeepLink, SYNBO_WALLET} from '@synbo/bridge-sdk';

const link = buildWalletConnectDeepLink(wcUri); // synbowallet://wc?uri=...
const universal = buildWalletConnectDeepLink(wcUri, {universal: true});
// https://bridge.synbo.ai/wc#uri=...
```

列表展示用 `SYNBO_WALLET.name` / `SYNBO_WALLET.icon`。

---

## 方式 3：已在钱包内置 Browser

```ts
import {isSynboWalletInjected} from '@synbo/bridge-sdk';

if (isSynboWalletInjected()) {
  await window.ethereum!.request!({method: 'eth_requestAccounts'});
}
```

`window.ethereum.isSynboWallet === true`（并可能带 `isMetaMask` 兼容探测）。**不要**再 `createSession`。

---

## 方式 4：`open` 深链

把 https 页塞进钱包内置 Browser（不是跨 App 签名）：

```ts
import {buildOpenInWalletUrl} from '@synbo/bridge-sdk';

location.href = buildOpenInWalletUrl('https://your.dapp/', {universal: true});
// synbowallet://open?url=...  /  https://bridge.synbo.ai/open#url=...
```

---

## 钱包信息与 Logo

```ts
import {SYNBO_WALLET, getSynboWalletMeta} from '@synbo/bridge-sdk';

const wallet = getSynboWalletMeta();
// name / icon (data URI) / scheme / rdns / links.native|universal
```

| 字段要点 | 值 |
| --- | --- |
| `scheme` | `synbowallet` |
| `bridgeScheme` | `synbo`（QR：`synbo://bridge?...`） |
| `universalLinkHost` | `bridge.synbo.ai` |
| `rdns` | `club.synbo.wallet` |

包内 PNG（`assets/`）：`synbo-mark-128.png` / `synbo-mark.png` / `synbo-app-icon.png`。无打包器时优先用 `SYNBO_WALLET.icon`。

---

## UI 建议

| 按钮 | 行为 |
|------|------|
| **用 SynboWallet 连接**（桌面 / 外置浏览器） | Bridge：`createSession` + QR / `buildBridgeLaunchUrl` |
| **用 SynboWallet 连接**（移动 App / WC） | `buildWalletConnectDeepLink` |
| **在 SynboWallet 中打开** | `buildOpenInWalletUrl` |

图标与文案统一用 `SYNBO_WALLET`。

---

## 与 App 的边界

| 角色 | 位置 | 职责 |
| --- | --- | --- |
| **本包（出站）** | 第三方 dApp / 外置浏览器 | 建会话、出码、EIP-1193 Provider、深链助手 |
| **Bridge Receiver（入站）** | SynboWallet `features/bridge` | 扫码/深链 → JWT `role=wallet` → 审批 → 加密回包 |
| **内置 Browser** | SynboWallet | 注入 ethereum；`open` 深链；**不走 Bridge** |

App 配置同样用 `SYNBO_BRIDGE_API_BASE_URL=https://bridge.synbo.ai`（见 `SynboWallet` release / xcconfig 示例）。

---

## 开发

```bash
npm install
npm run build   # tsc -> dist/
npm test

# 更换 assets/synbo-mark-128.png 后：
npm run generate:logo   # 或 python3 scripts/generate-logo-data.py
```
