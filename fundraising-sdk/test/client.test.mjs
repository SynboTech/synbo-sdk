import assert from 'node:assert/strict'
import test from 'node:test'
import {
  ApiError,
  FundraisingAdminClient,
  FundraisingClient,
  aggregateCandles,
  fillCandleGaps,
  mergeCandleUpdates,
} from '../dist/index.js'

test('queries candles with unambiguous deployment identity', async () => {
  let requested
  const client = new FundraisingClient({
    baseUrl: 'https://api.example.test/',
    fetch: async (input, init) => {
      requested = { url: String(input), init }
      return Response.json({ data: [], meta: { interval: '1m', timezone: 'UTC' } })
    },
  })

  const result = await client.getOrderCandles(7, 42, { interval: '5m', fill_gaps: true })
  assert.equal(
    requested.url,
    'https://api.example.test/api/v1/deployments/7/orders/42/candles?interval=5m&fill_gaps=true',
  )
  assert.equal(requested.init.headers.has('authorization'), false)
  assert.deepEqual(result.data, [])
})

test('resolves a fresh bearer token per request', async () => {
  const client = new FundraisingAdminClient({
    baseUrl: 'https://api.example.test',
    getAccessToken: () => 'fresh-token',
    fetch: async (_input, init) => {
      assert.equal(init.headers.get('authorization'), 'Bearer fresh-token')
      return Response.json({ data: [] })
    },
  })

  assert.deepEqual(await client.listContractVersions(), [])
})

test('provides chart-ready candle defaults', async () => {
  let requested
  const client = new FundraisingClient({
    baseUrl: 'https://api.example.test',
    fetch: async input => {
      requested = String(input)
      return Response.json({
        data: [],
        meta: {
          interval: '15m', source_interval: '1m', timezone: 'UTC', gap_filled: true,
          truncated: false, synthetic_count: 0, from: '2026-07-22T00:00:00Z', to: '2026-07-22T01:00:00Z',
        },
      })
    },
  })

  await client.getChartCandles(7, 42, { interval: '15m', includeProvisional: false })
  assert.equal(
    requested,
    'https://api.example.test/api/v1/deployments/7/orders/42/candles?interval=15m&fill_gaps=true&include_provisional=false',
  )
})

test('queries check history with deployment identity', async () => {
  let requested
  const client = new FundraisingClient({
    baseUrl: 'https://api.example.test',
    fetch: async input => {
      requested = String(input)
      return Response.json({ data: [] })
    },
  })

  const response = await client.getOrderCheckHistory(7, 42, { limit: 200 })
  assert.equal(
    requested,
    'https://api.example.test/api/v1/deployments/7/orders/42/check-history?limit=200',
  )
  assert.deepEqual(response.data, [])
})

test('queries market tickers with deployment identity', async () => {
  let requested
  const client = new FundraisingClient({
    baseUrl: 'https://api.example.test',
    fetch: async input => {
      requested = String(input)
      return Response.json({ data: [] })
    },
  })

  const response = await client.getMarketTickers(1, 7, [42, 43])
  assert.equal(
    requested,
    'https://api.example.test/api/v1/market/tickers?chain_id=1&deployment_id=7&order_ids=42%2C43',
  )
  assert.deepEqual(response.data, [])
})

test('queries deployment-scoped metadata and project content', async () => {
  const requested = []
  const client = new FundraisingClient({
    baseUrl: 'https://api.example.test',
    fetch: async input => {
      const url = String(input)
      requested.push(url)
      return Response.json({ data: url.endsWith('/metadata') ? null : [] })
    },
  })

  await client.getOrderMetadata(7, 42)
  await client.getOrderProjectBasics(7, 42)
  await client.getOrderFinancingProposals(7, 42)
  assert.deepEqual(requested, [
    'https://api.example.test/api/v1/deployments/7/orders/42/metadata',
    'https://api.example.test/api/v1/deployments/7/orders/42/project-basics',
    'https://api.example.test/api/v1/deployments/7/orders/42/financing-proposals',
  ])
})

test('aggregates sparse 1m candles and fills target gaps', () => {
  const source = [
    { deployment_id: 7, order_id: 42, bucket: '2026-07-22T10:00:00Z', open: '10', high: '12', low: '9', close: '11', volume_shares: '2', volume_payment: '20', trade_count: 1, finality_status: 'FINALIZED' },
    { deployment_id: 7, order_id: 42, bucket: '2026-07-22T10:02:00Z', open: '11', high: '15', low: '10', close: '14', volume_shares: '3', volume_payment: '30', trade_count: 2, finality_status: 'CONFIRMED' },
  ]
  const aggregated = aggregateCandles(source, '5m')
  assert.equal(aggregated.length, 1)
  assert.deepEqual(
    { open: aggregated[0].open, high: aggregated[0].high, low: aggregated[0].low, close: aggregated[0].close, volume: aggregated[0].volume_shares, count: aggregated[0].trade_count, finality: aggregated[0].finality_status },
    { open: '10', high: '15', low: '9', close: '14', volume: '5', count: 3, finality: 'CONFIRMED' },
  )

  const filled = fillCandleGaps(aggregated, {
    interval: '5m',
    from: '2026-07-22T10:00:00Z',
    to: '2026-07-22T10:15:00Z',
    now: '2026-07-22T11:00:00Z',
  })
  assert.equal(filled.length, 3)
  assert.equal(filled[1].synthetic, true)
  assert.equal(filled[1].close, '14')
  assert.equal(filled[1].volume_shares, '0')
  assert.equal(filled[1].deployment_id, 7)
})

test('merges repeated websocket minute updates idempotently', () => {
  const initial = [{ deployment_id: 7, order_id: 42, interval_sec: 60, bucket: '2026-07-22T10:00:00Z', close: '10', volume_shares: '1' }]
  const update = [{ deployment_id: 7, order_id: 42, interval_sec: 60, bucket: '2026-07-22T10:00:00Z', close: '12', volume_shares: '2' }]
  const merged = mergeCandleUpdates(initial, update)
  assert.equal(merged.length, 1)
  assert.equal(merged[0].close, '12')
  assert.equal(merged[0].volume_shares, '2')
})

test('throws a structured ApiError', async () => {
  const client = new FundraisingClient({
    baseUrl: 'https://api.example.test',
    retries: 0,
    fetch: async () => Response.json(
      { error: 'deployment not found', code: 'NOT_FOUND', details: { id: 9 } },
      { status: 404, headers: { 'x-request-id': 'req-1' } },
    ),
  })

  await assert.rejects(
    () => client.getOrder(9, 1),
    (error) => {
      assert.ok(error instanceof ApiError)
      assert.equal(error.status, 404)
      assert.equal(error.code, 'NOT_FOUND')
      assert.equal(error.requestId, 'req-1')
      return true
    },
  )
})
