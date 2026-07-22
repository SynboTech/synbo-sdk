# @synbo/wallet-api-sdk

Synbo **Wallet REST** 客户端。覆盖：

| 能力 | 路径 | 后端 |
|---|---|---|
| 链 / Token 配置 | `GET /wallet/config` | wallet-server |
| dApp 目录 / Banner | `GET /market-api/dapps`、`/market-api/banners`（公开） | wallet-server |
| dApp 权限 | `/dapp-permissions`（需 JWT） | wallet-server（2026-07 迁入） |
| 平台运行时配置 | `GET /app/runtime-config` | club-service（直连 wallet 端口会 404） |
| App 更新检查 | `GET /app-updates/check`（公开） | club-service（直连 wallet 端口会 404） |

后两个端点仅在 baseUrl 指向网关/club-service 时可用；本地开发直连 `:18083` 时不要调用。

## 重要：不是钱包引擎

| 本包（wallet-api-sdk） | **不是**本包（App 内 wallet-runtime / engine） |
|---|---|
| REST 配置与目录 | Keyring / 助记词 |
| dApp 权限 CRUD | RPC 余额刷新 |
| app-updates 检查 | WalletConnect / 签名 |

详见 `FrontApp/sdk/sdk-boundaries.md`。

## 使用

```ts
import { createWalletApiSdk } from '@synbo/wallet-api-sdk';

const walletApi = createWalletApiSdk({
  baseUrl: 'https://wallet.synbo.ai', // product001；本地 :18083
  getAccessToken: async () => session.accessToken,
});

const config = await walletApi.getWalletConfig();
const dapps = await walletApi.listDapps({ category: 'defi' });
```

## 在 SynboWallet App 中的接入（2026-07）

App 通过 `file:../sdk/wallet-api-sdk` + metro `extraNodeModules` 引用本包，三个 Service 已切换：

| App Service | SDK 方法 | baseUrl |
|---|---|---|
| `DappDirectoryApiService` | `listDapps` / `searchDapps` / `listBanners` | `SYNBO_WALLET_API_BASE_URL`（product001：`https://wallet.synbo.ai`；本地 `:18083`） |
| `WalletConfigApiService` | `getWalletConfig` | `SYNBO_WALLET_API_BASE_URL` |
| `DappPermissionApiService` | `listPermissions` / `savePermission` / `revokePermission` | `SYNBO_WALLET_API_BASE_URL`（`/dapp-permissions` 已迁至 wallet-server） |

product001 使用独立 wallet host；未配时回落 `SYNBO_API_BASE_URL`。
