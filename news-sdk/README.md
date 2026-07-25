# @synbo/news-sdk

NEWS Service **用户端** TypeScript 客户端（公开 contents + feeds 读接口）。

- 完整契约源：`NEWS Service/api/openapi.yaml`（本地/CI 有该仓时）
- **版本控制中的用户端子集（canonical）**：本包 `openapi.public.yaml`
- **不含** admin / 审核 / 分发写操作

## 安装

```bash
npm install file:../sdk/news-sdk
```

## 使用

```ts
import {createNewsSdk} from '@synbo/news-sdk';

const news = createNewsSdk({
  baseUrl: 'https://news.example.com',
  platform: 'synbo-wallet',
  getServiceToken: () => process.env.NEWS_SERVICE_TOKEN,
});

const page = await news.listPublishedContents({locale: 'zh-CN', limit: 20});
const detail = await news.getPublishedContent(page.items[0].id, {locale: 'zh-CN'});
const feed = await news.getPublishedFeed('home', {limit: 10});
```

错误体与服务端一致为扁平结构：`{code,message,requestId}`。

## 重新生成类型

```bash
npm run gen   # 从 NEWS 完整 openapi 抽出子集写入本包，再生成 TS
npm test
```
