# product001 服务端点（SDK / App）

对应运维清单：`pem/运维.md`（product_club_1 / `129.226.54.235`）。  
与 **product002**（FundraisingV2，见 `pem/运维2.md`）分离。

标记：`SYNBO_PRODUCT_ID=product001`

## SDK Base URL

| SDK / 能力 | 环境变量 | 生产 Base URL | 本地直连 |
|---|---|---|---|
| Club REST / IM 控制面 | `SYNBO_CLUB_API_BASE_URL`（主回落 `SYNBO_API_BASE_URL`） | `https://club.synbo.ai` | `http://127.0.0.1:18080` |
| `@synbo/auth-sdk` | `SYNBO_AUTH_API_BASE_URL` | `https://auth.synbo.ai` | `http://127.0.0.1:18086` |
| `@synbo/points-sdk` | `SYNBO_POINTS_API_BASE_URL` | `https://points.synbo.ai` | `http://127.0.0.1:18088` |
| `@synbo/blog-sdk` | `SYNBO_BLOG_API_BASE_URL` | `https://blog.synbo.ai` | `http://127.0.0.1:18082` |
| `@synbo/wallet-api-sdk` | `SYNBO_WALLET_API_BASE_URL` | `https://wallet.synbo.ai` | `http://127.0.0.1:18083` |
| `@synbo/bridge-sdk` | `SYNBO_BRIDGE_API_BASE_URL` | `https://bridge.synbo.ai` | `http://127.0.0.1:18087` |

## 域名角色（摘自运维）

| 域名 | 角色 | 反代 |
|---|---|---|
| `https://club.synbo.ai` | Club 公开 API | `:18080` |
| `https://club-m.synbo.ai` | Club 管理后台（浏览器，非 App SDK） | `:18081` |
| `https://blog.synbo.ai` | Blog 公开 API（`/blog-api/`） | `:18082` |
| `https://blog-m.synbo.ai` | Blog 运营站 `/ops/`（非 App SDK） | `:18082` |
| `https://auth.synbo.ai` | Auth API（JWT 签发） | `:18086` |
| `https://points.synbo.ai` | Points 用户 API（账户 / 流水） | `:18088` |
| `https://wallet.synbo.ai` | Wallet API | `:18083` |
| `https://bridge.synbo.ai` | Bridge API | `:18087` |

约定：带 `-m` = 管理/运营后台；不带 = 业务/公开 API。

官方浏览器前端可以来自 `*.synbo.ai`、`*.synbo.io`、`*.synbo.xyz`。登录服务固定使用 `https://auth.synbo.ai`；浏览器来源由服务端根据可信 `Origin` 归因，不要求用户再次选择应用或登录。

## App 构建示例

- Android：`FrontApp/SynboWallet/android/release.properties.example`
- iOS：`FrontApp/SynboWallet/ios/SynboWallet/SynboConfig.local.xcconfig.example`

包文档：

- [auth-sdk/README.md](./auth-sdk/README.md)
- [points-sdk/README.md](./points-sdk/README.md)
- [blog-sdk/README.md](./blog-sdk/README.md)
- [bridge-sdk/README.md](./bridge-sdk/README.md)
