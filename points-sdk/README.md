# @synbo/points-sdk

Synbo 用户积分 REST 客户端。它只提供当前登录用户的积分账户和不可变流水，不包含运营后台或服务间事件接口。

- OpenAPI：[points.openapi.json](<../../../Backend Web/contracts/points.openapi.json>)
- 生产 Base URL：`https://points.synbo.ai`
- 环境变量：`SYNBO_POINTS_API_BASE_URL`
- 本地直连：`http://127.0.0.1:18088`
- 鉴权：复用 `@synbo/auth-sdk` 签发的 App JWT

## 安装

```json
{
  "dependencies": {
    "@synbo/points-sdk": "file:../sdk/points-sdk"
  }
}
```

## 快速开始

```ts
import {createPointsSdk, PointsApiError} from '@synbo/points-sdk';

const points = createPointsSdk({
  baseUrl: 'https://points.synbo.ai',
  getAccessToken: async () => authSession.accessToken,
  onUnauthorized: async () => {
    const session = await refreshAuthSession();
    return session?.accessToken;
  },
});

const account = await points.getMyAccount();
const firstPage = await points.getMyLedger({limit: 50});
const nextPage = firstPage.nextCursor
  ? await points.getMyLedger({cursor: firstPage.nextCursor, limit: 50})
  : undefined;
```

也可以在单次调用中直接传入 JWT：

```ts
await points.getMyAccount(accessToken);
await points.getMyLedger({limit: 20}, accessToken);
```

## API

| SDK 方法 | HTTP | 说明 |
| --- | --- | --- |
| `getMyAccount(accessToken?)` | `GET /points-api/v1/me` | 余额、累计获得和累计支出 |
| `getMyLedger(query?, accessToken?)` | `GET /points-api/v1/me/ledger` | 按 cursor 分页读取不可变流水 |

`limit` 会被 SDK约束到 `1–100`。流水包含积分变化、变化后余额、行为代码、来源 Client ID、操作者和元数据。
`nextCursor` 是服务端生成的稳定不透明游标，同时包含时间和流水 ID；调用方只能原样回传，
不能解析或自行生成。迁移期间服务端仍接受旧的 RFC3339 时间戳游标。

所有积分整数均由 API、事务逻辑和数据库限制在 JavaScript 安全整数范围 `±9,007,199,254,740,991`；账户余额和累计值始终为非负安全整数，因此 SDK 使用 `number` 不会丢失精度。

## 错误

SDK 统一抛出 `PointsApiError`：

| code | 说明 |
| --- | --- |
| `UNAUTHORIZED` | JWT 缺失、过期、撤销或用户已停用 |
| `POINTS_NETWORK_ERROR` | 网络或超时 |
| `POINTS_SERVER_ERROR` | Points 服务端错误 |
| 其他后端 code | 原样保留，便于调用方记录和诊断 |

配置 `onUnauthorized` 后，SDK 遇到一次 401 会请求宿主刷新 Auth 会话，并使用新 Access Token 重试一次。SDK自身不保存 refresh token。

## 安全边界

本包不会暴露：

- `/points-admin-api/*`：行为、积分规则、人工调分和运营查询；
- `/internal/points/*`：可信服务事件与 Outbox 投递；
- 任何修改历史流水或直接给当前用户加分的方法。

前端行为必须先由可信业务后端确认，再通过 Outbox 或内部事件交给 points-server 幂等处理。
