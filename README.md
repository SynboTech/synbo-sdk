# Synbo 前端 SDK

本目录集中存放可复用的前端 OpenAPI / 协议 SDK 包：

| 目录 | 包名 | 说明 |
|---|---|---|
| `auth-sdk/` | `@synbo/auth-sdk` | Auth REST（会话 / 多地址 / 主页）；签发共享 JWT |
| `points-sdk/` | `@synbo/points-sdk` | 用户积分账户与不可变流水；JWT 由宿主注入 |
| `notification-sdk/` | `@synbo/notification-sdk` | 统一站内通知、未读数、阅读状态与偏好；JWT 由宿主注入 |
| `blog-sdk/` | `@synbo/blog-sdk` | Vblog REST（`/blog-api/v1/*`）；JWT 由宿主注入 |
| `wallet-api-sdk/` | `@synbo/wallet-api-sdk` | Wallet REST（config / runtime / dapps / updates） |
| `bridge-sdk/` | `@synbo/bridge-sdk` | Wallet Bridge 出站（WS / E2E）+ 深链 / 品牌元数据；**勿**装进 App Receiver |
| `doors-sdk/` | `@synbo/doors-sdk` | SynboDoor REST（由 `SynboDoors/contracts` 生成） |
| `fundraising-sdk/` | `@synbo/fundraising-sdk` | Fundraising REST（由 `FundraisingV2` OpenAPI 生成） |
| `mcs-sdk/` | `@synbo/mcs-sdk` | 多语言翻译公开接入 API（`X-API-Key`；不含 admin） |
| `news-sdk/` | `@synbo/news-sdk` | NEWS 公开 contents + feeds 读接口（不含 admin/审核写） |

- 边界约定（含 wallet-api vs wallet-runtime）：[sdk-boundaries.md](./sdk-boundaries.md)
- **product001** 端点与域名：[product001-services.md](./product001-services.md)
- 运维主机 / Docker / 密钥：仓库外 `pem/运维.md`（勿提交）

在 SynboWallet 中引用示例：

```json
"@synbo/auth-sdk": "file:../sdk/auth-sdk",
"@synbo/blog-sdk": "file:../sdk/blog-sdk",
"@synbo/points-sdk": "file:../sdk/points-sdk",
"@synbo/notification-sdk": "file:../sdk/notification-sdk"
```

在独立项目中引用示例：

```json
"@synbo/doors-sdk": "file:../../../FrontApp/sdk/doors-sdk",
"@synbo/fundraising-sdk": "file:../../FrontApp/sdk/fundraising-sdk"
```
