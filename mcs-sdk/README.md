# @synbo/mcs-sdk

Multilingual Content Service **公开接入** TypeScript 客户端。

- 契约：`Multilingual Content Service/api/openapi.yaml`
- **不含** `admin-openapi.yaml`（管理后台）
- 鉴权：`X-API-Key`

## 安装

```bash
npm install file:../sdk/mcs-sdk
```

## 使用

```ts
import {createMcsSdk} from '@synbo/mcs-sdk';

const mcs = createMcsSdk({
  baseUrl: 'https://translation.example.com/v1',
  apiKey: process.env.MCS_API_KEY!,
});

const created = await mcs.createContent(
  {
    content_type: 'article',
    external_content_id: 'news-123',
    owner_id: 'editor-8',
    source_text: '需要翻译的纯文本',
  },
  {idempotencyKey: crypto.randomUUID()},
);

const batch = await mcs.batchGetTranslations([
  {content_type: 'article', external_content_id: 'news-123', language: 'en'},
]);
```

错误体与服务端一致为扁平结构：`{code,message,request_id,retryable}`。
写接口仅在带 `Idempotency-Key` 时做网络重试。

## 重新生成类型

```bash
npm run gen
npm test
```
