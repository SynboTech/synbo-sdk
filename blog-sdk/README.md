# @synbo/blog-sdk

Synbo **Vblog** REST 客户端：`/blog-api/v1/*`（product001）。

- 契约源：`Backend Web/contracts/blog.openapi.json`
- **不包含登录**：JWT 由宿主注入（与 Club 等共享同一 auth 会话）
- 零运行时依赖（仅全局 `fetch`）
- 响应信封 `{ ok, data }` 由 SDK 解包，调用方只拿到 `data`

版本：`0.2.0` · 边界总览：[sdk-boundaries.md](../sdk-boundaries.md)

---

## product001 服务端点

对应运维清单：`pem/运维.md`（product_club_1）。完整 SDK 端点表见 [product001-services.md](../product001-services.md)。

| 项 | 值 |
| --- | --- |
| 环境变量 | `SYNBO_BLOG_API_BASE_URL` |
| 生产 Base URL | `https://blog.synbo.ai` |
| API 前缀 | `/blog-api/`（SDK 已带 `/blog-api/v1/...`） |
| Docker 容器 | `backendweb-blog-server-1` → 主机 `18082` |
| Nginx | `blog.synbo.ai` → `127.0.0.1:18082` |
| 本地直连 | `http://127.0.0.1:18082` |
| 运营后台（非本 SDK） | `https://blog-m.synbo.ai/ops/` |
| 产品标记 | `SYNBO_PRODUCT_ID=product001` |

`baseUrl` 填**域名根**（如 `https://blog.synbo.ai`），不要带 `/blog-api`。

已知限制（运维）：Blog 媒体上传未接 MinIO 时会 503（错误码 `MEDIA_NOT_CONFIGURED`）。密钥与 Ops 账号只在 `pem/运维.md`。

---

## 安装

```bash
# 仓库内
npm install ../sdk/blog-sdk
# 或 SynboWallet/package.json:
#   "@synbo/blog-sdk": "file:../sdk/blog-sdk"
```

---

## 快速开始

```ts
import {createBlogSdk, BlogApiError} from '@synbo/blog-sdk';

const blog = createBlogSdk({
  baseUrl: 'https://blog.synbo.ai', // 本地: http://127.0.0.1:18082
  getAccessToken: async () => session.accessToken, // 来自 @synbo/auth-sdk
  onUnauthorized: async () => refreshAccessToken(), // 可选：401 后刷新并重试一次
});

const feed = await blog.feedLatest({limit: 20});
const post = await blog.createPost({
  actorType: 'USER',
  content: 'hello',
  idempotencyKey: 'client-key-1',
});
```

配置项：`baseUrl`（必填）、`getAccessToken`、`onUnauthorized`、`timeoutMs`（默认 15s）、`retries`（默认 1）。

- **读**接口可不带 token（带 token 时可能多返回 `likedByMe` / `bookmarkedByMe` / `followedByMe`）
- **写**接口（发帖 / 点赞 / 评论 / 关注 / 收藏 / 举报等）需要有效 JWT

正文/评论里的 `@handle` / `@0x…` 由服务端解析并推送 `MENTION` 通知，无需额外 API。

---

## API 一览

### Posts

| 方法 | HTTP | Auth |
| --- | --- | --- |
| `createPost(input)` | `POST /blog-api/v1/posts` | 需要 |
| `getPost(postId)` | `GET .../posts/:id` | 可选 |
| `updatePost(postId, input)` | `PATCH .../posts/:id` | 需要 |
| `deletePost(postId)` | `DELETE .../posts/:id` | 需要 |
| `recordPostView(postId)` | `POST .../posts/:id/view` | 公开 |

`createPost` 支持 `idempotencyKey` → 请求头 `Idempotency-Key`。帖子含 `status`（含草稿）、`visibility`。

### Feeds / Search / Tags

| 方法 | HTTP |
| --- | --- |
| `feedLatest(query?)` | `GET /blog-api/v1/feeds/latest` |
| `feedFollowing(query?)` | `GET /blog-api/v1/feeds/following` |
| `feedRecommended(query?)` | `GET /blog-api/v1/feeds/recommended` |
| `searchPosts(q, query?)` | `GET /blog-api/v1/search/posts` |
| `actorPosts(type, id, query?)` | `GET /blog-api/v1/actors/:type/:id/posts` |
| `listTags()` | `GET /blog-api/v1/tags` |
| `tagPosts(tagId, query?)` | `GET /blog-api/v1/tags/:id/posts` |

分页：`BlogPageQuery`（`limit` / `cursor` 等）。

### Likes / Bookmarks / Comments

| 方法 | HTTP |
| --- | --- |
| `likePost` / `unlikePost` | `PUT` / `DELETE .../posts/:id/like` |
| `addBookmark` / `removeBookmark` | `PUT` / `DELETE .../posts/:id/bookmark` |
| `listBookmarks(query?)` | `GET /blog-api/v1/me/bookmarks` |
| `listComments` / `createComment` | `.../posts/:id/comments` |
| `deleteComment(commentId)` | `DELETE /blog-api/v1/comments/:id` |

### Follows / Stats

| 方法 | HTTP |
| --- | --- |
| `follow` / `unfollow` | `PUT` / `DELETE /blog-api/v1/follows` |
| `followStatus` / `followStatusBatch` | status 查询 |
| `actorFollowers` / `actorFollowing` | actors 子路径 |
| `actorStats` | actors stats |
| `followActivity(query?)` | `GET /blog-api/v1/me/follow-activity` |

### Notifications / Reports

| 方法 | HTTP |
| --- | --- |
| `listNotifications(query?)` | `GET /blog-api/v1/me/notifications` |
| `markNotificationsRead({ ids?, all? })` | `POST .../notifications/read` |
| `createReport(input)` | `POST /blog-api/v1/reports` |

---

## 错误

抛出 `BlogApiError`。契约码（透传）含：`VALIDATION_ERROR`、`UNAUTHORIZED`、`FORBIDDEN`、`NOT_FOUND`、`RATE_LIMITED`、`MEDIA_NOT_CONFIGURED`、`VBLOG_*` 等（见 `BLOG_API_ERROR_CODES` / `isBlogApiErrorCode`）。

传输失败归一为：

| code | 场景 |
| --- | --- |
| `BLOG_NETWORK_ERROR` | 超时、中断、网络失败 |
| `BLOG_UNKNOWN_ERROR` | 其它未映射错误 |

可用 `toBlogApiError` 做归一化。

---

## App 集成（SynboWallet）

已接入：`src/features/blog/services/BlogApiService.ts`（薄继承 `BlogSdk`，默认 `SYNBO_BLOG_API_BASE_URL`）。

新代码可直接 `import { createBlogSdk, BlogSdk } from '@synbo/blog-sdk'`；错误类从 SDK 再导出（`BlogErrors.ts`）。

JWT 来源：同一 App 会话（`@synbo/auth-sdk` → `AuthSdkService`），经 `getAccessToken` 注入。

构建示例同 auth：`release.properties.example` / `SynboConfig.local.xcconfig.example`。

---

## 边界

| 属于本 SDK | 不属于本 SDK |
| --- | --- |
| posts / feeds / tags / likes / comments / follows / search / bookmarks / notifications / reports | 钱包登录（用 auth-sdk） |
| `BlogApiError` 归一化、token 注入钩子 | Club 业务、IM、Ops 后台 |
| | UI / Store / 导航 |

与 auth 配合：

```ts
import {createAuthSdk} from '@synbo/auth-sdk';
import {createBlogSdk} from '@synbo/blog-sdk';

const auth = createAuthSdk({baseUrl: 'https://auth.synbo.ai'});
// ... challenge → sign → verify → session

const blog = createBlogSdk({
  baseUrl: 'https://blog.synbo.ai',
  getAccessToken: async () => session.accessToken,
});
```
