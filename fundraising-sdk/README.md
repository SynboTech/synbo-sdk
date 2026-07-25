# @synbo/fundraising-sdk

由 `FundraisingV2/web_admin/contracts/fundraising.openapi.yaml` 驱动的 TypeScript SDK，适用于浏览器、Node.js 18+ 和边缘运行时。

包位置：`FrontApp/sdk/fundraising-sdk`（canonical）。从 FundraisingV2 重新生成类型：

```bash
# in FundraisingV2/web_admin
node scripts/gen-ts-types.mjs
```

## 安装

```bash
# monorepo / sibling checkout
npm install file:../sdk/fundraising-sdk
# or from FundraisingV2 apps:
# "@synbo/fundraising-sdk": "file:../../FrontApp/sdk/fundraising-sdk"

npm install @synbo/fundraising-sdk
```

## 公开查询

```ts
import { FundraisingClient } from '@synbo/fundraising-sdk'

const client = new FundraisingClient({ baseUrl: 'https://api.example.com' })

const candles = await client.getChartCandles(12, 1001, {
  interval: '15m',
  gapPolicy: 'previous-close',
  includeProvisional: true,
})

const checks = await client.getOrderCheckHistory(12, 1001, { limit: 200 })
const tickers = await client.getMarketTickers(1, 12, [1001])
const metadata = await client.getOrderMetadata(12, 1001)
const projectBasics = await client.getOrderProjectBasics(12, 1001)
```

订单身份始终使用 `(deploymentId, orderId)`，避免同一 Chain ID 下多个合约版本产生歧义。

服务端仅持久化有成交的稀疏 1m K 线，并权威聚合 `5m/15m/30m/1h/4h/1d`。
`getChartCandles` 默认用上一收盘价补齐目标周期；补齐项会标记 `synthetic=true`，且成交量、成交笔数为 0。
如需分析真实成交事实，可调用 `getOrderCandles` 并保持 `fill_gaps=false`。

SDK 还导出 `aggregateCandles`、`fillCandleGaps`、`mergeCandleUpdates` 和
`prepareChartCandles`。这些纯函数适用于完整离线窗口或 WebSocket 1m 更新；历史查询应优先使用服务端聚合，避免客户端因缺少源数据产生不完整 K 线。

## 管理接口

```ts
import { FundraisingAdminClient } from '@synbo/fundraising-sdk'

const admin = new FundraisingAdminClient({
  baseUrl: 'https://api.example.com',
  getAccessToken: () => sessionStorage.getItem('access_token') ?? undefined,
})

const deployments = await admin.listContractDeployments(1)
await admin.validateContractDeployment(deployments[0].id)
await admin.enableContractDeployment(deployments[0].id)
```

SDK 默认对 GET 请求进行两次瞬时错误重试，超时为 15 秒。可通过构造参数或单次 `request` 调用覆盖；`ApiError` 会保留 HTTP 状态、业务错误码、详情与请求 ID。

完整 OpenAPI 类型可从 `@synbo/fundraising-sdk/generated` 导入，未封装的新接口可使用 `client.request<T>(path, options)` 调用。

## 构建 / 测试 / 发布

在本目录执行：

```bash
npm test
npm pack --dry-run
npm publish
```

发布前应由 CI 执行 OpenAPI 生成检查、SDK 测试和 `npm pack --dry-run`。正式发布建议使用 npm trusted publishing，并保持 `publishConfig.provenance` 开启。
