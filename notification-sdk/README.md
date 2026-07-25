# @synbo/notification-sdk

Synbo 生态站内通知客户端。它复用 `@synbo/auth-sdk` 的 Access Token，不接触 Refresh Token，也不暴露运营、活动发布或服务间事件接口。

- OpenAPI：`Backend Web/contracts/notification.openapi.json`
- 生产 Base URL：`https://notification.synbo.ai`
- 本地直连：`http://127.0.0.1:18089`
- 官方前端来源仍允许 `*.synbo.ai`、`*.synbo.io`、`*.synbo.xyz`

```ts
import {createNotificationSdk} from '@synbo/notification-sdk';

const notification = createNotificationSdk({
  baseUrl: 'https://notification.synbo.ai',
  getAccessToken: async () => authSession.accessToken,
  onUnauthorized: async () => (await refreshAuthSession())?.accessToken,
});

const unread = await notification.getUnreadCount();
const inbox = await notification.getInbox({page: 1, pageSize: 20, unread: true});
const next = inbox.nextCursor
  ? await notification.getInbox({cursor: inbox.nextCursor, pageSize: 20, unread: true})
  : undefined;
await notification.markRead(inbox.items[0].id);
await notification.markAllRead();
```

用户可通过 `getPreferences()` 和 `savePreferences(items)` 管理分类偏好。站内安全通知是账号保护记录；即使用户关闭外部 Push/Email，服务仍可保留必要的站内安全记录。

SDK 遇到 401 时最多调用一次宿主提供的 `onUnauthorized`，不会自行保存或刷新登录凭据。网络错误与后端错误以 `HttpError` 返回。
