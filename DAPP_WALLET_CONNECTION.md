# 生态 dApp 如何连接 SynboWallet

SynboWallet 提供多条**互不混用**的通道。集成方应先按场景选型，不要默认上 Bridge。

实现与品牌资源以 **`@synbo/bridge-sdk`** 为准（README 含完整用法 + `SYNBO_WALLET` logo/元数据）。

## 选型

| 场景 | 通道 | dApp 要做的事 |
|------|------|----------------|
| 用户在 **App 内置 Browser** 打开你的站 | 注入 `window.ethereum` | 标准 EIP-1193；`isSynboWalletInjected()` |
| 外链希望「用 SynboWallet 打开网站」 | `open` 深链 → 内置 Browser | `buildOpenInWalletUrl`（不是跨 App 签名） |
| 用户留在 **系统浏览器 / 桌面** | Wallet Bridge | `SynboBridge.createSession` + 扫码 |
| **App A 调钱包 A**（原生 / WC） | WalletConnect | WC SDK + `buildWalletConnectDeepLink` |
| Connect 列表展示 | 品牌元数据 | `SYNBO_WALLET.name` / `.icon` |

```
App 内打开站点 ──► 注入 ethereum ──► 审批 UI     （不走 Bridge，不需要上桥 JWT）
系统浏览器站点 ──► bridge-sdk 扫码 ──► Bridge WS ──► 审批 UI
其它钱包/原生 ──► WalletConnect
```

## 1. App 内打开（推荐移动端首选）

### 能力

- App WebView 注入 `window.ethereum`（`isSynboWallet: true`，并兼容 `isMetaMask` 探测）
- 连接 / 签名 / 发交易走既有审批；listed + trusted 站点可走平台可信策略（仅 `transport: browser`）
- **不要**再调用 `SynboBridge.createSession()`

### 深链（从外部站点一键进 Browser）

```text
synbowallet://open?url=<encodeURIComponent(https://your.dapp/...)>
https://bridge.synbo.ai/open#url=<encodeURIComponent(https://your.dapp/...)>
```

新 SDK 只生成 `bridge.synbo.ai`；钱包在迁移期仍接受旧的
`link.synbo.club` Universal Link。

SDK 助手：

```ts
import {
  SYNBO_WALLET,
  buildOpenInWalletUrl,
  isSynboWalletInjected,
} from '@synbo/bridge-sdk';

// Connect 按钮：<img src={SYNBO_WALLET.icon} /> {SYNBO_WALLET.name}

if (isSynboWalletInjected()) {
  // 已在 App 内置 Browser：直接 ethereum.request
} else {
  location.href = buildOpenInWalletUrl(location.href, { universal: true });
}
```

要求：

1. 目标 URL 必须是 `http:` / `https:`（`javascript:` 等会被拒绝）
2. 建议将站点登记到 Synbo dApp 目录（发现页 / 可信策略）
3. 用户需已安装并解锁 App；未安装时 Universal Link 应落到下载引导页

### UI 文案建议

- 主按钮：**在 SynboWallet 中打开** → `open` 深链  
- 次按钮：**扫码连接（桌面 / 外置浏览器）** → Bridge QR  

## 2. Wallet Bridge（仅外部浏览器）

当用户必须留在 Chrome / Safari / 桌面站时：

1. Origin 加入 dApp 目录且 `enabled=TRUE`
2. `npm i @synbo/bridge-sdk`
3. `createSession()` → 展示 `session.uri` 二维码（或移动端打开该 URI）
4. `wallet_connected` 后用 `BridgeProvider` 发 EIP-1193 请求

详见 `bridge-sdk/README.md` 与 `Backend Web/docs/WALLET_BRIDGE_GUIDE.md`。

**不要**在已注入 `isSynboWallet` 的页面里再起 Bridge（双通道冲突、多余 JWT 门槛）。

## 3. WalletConnect

标准 WalletConnect v2；唤起 SynboWallet：

```text
synbowallet://wc?uri=<encoded wc uri>
https://bridge.synbo.ai/wc#uri=<encoded wc uri>
```

## 常见误区

| 误区 | 正确做法 |
|------|----------|
| 「接钱包 = 必须 Bridge」 | App 内打开用注入 provider |
| App Browser 里还弹 Bridge 二维码 | 检测 `isSynboWalletInjected()` 后跳过 |
| 用 Bridge 代替「打开 URL」 | 用 `/open?url=` 深链 |
| 以为 Bridge 不需要登录 | 钱包侧上桥需要 App JWT（解锁后可静默登录） |
