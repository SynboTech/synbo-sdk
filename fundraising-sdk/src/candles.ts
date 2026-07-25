import type { CandleInterval, TradeCandle } from './types.js'

const INTERVAL_SECONDS: Record<CandleInterval, number> = {
  '1m': 60,
  '5m': 300,
  '15m': 900,
  '30m': 1_800,
  '1h': 3_600,
  '4h': 14_400,
  '1d': 86_400,
}

const FINALITY_RANK = { PROVISIONAL: 0, CONFIRMED: 1, FINALIZED: 2 } as const

export function intervalSeconds(interval: CandleInterval): number {
  return INTERVAL_SECONDS[interval]
}

function bucketMillis(candle: TradeCandle): number | undefined {
  if (!candle.bucket) return undefined
  const value = Date.parse(candle.bucket)
  return Number.isFinite(value) ? value : undefined
}

function integerAdd(a?: string, b?: string): string {
  try {
    return (BigInt(a || '0') + BigInt(b || '0')).toString()
  } catch {
    throw new TypeError('candle volume fields must be integer strings')
  }
}

function compareDecimal(a?: string, b?: string): number {
  const normalize = (value?: string) => {
    const [whole = '0', fraction = ''] = (value || '0').split('.')
    return { whole: whole.replace(/^0+(?=\d)/, ''), fraction: fraction.replace(/0+$/, '') }
  }
  const left = normalize(a)
  const right = normalize(b)
  if (left.whole.length !== right.whole.length) return left.whole.length > right.whole.length ? 1 : -1
  if (left.whole !== right.whole) return left.whole > right.whole ? 1 : -1
  const width = Math.max(left.fraction.length, right.fraction.length)
  const lf = left.fraction.padEnd(width, '0')
  const rf = right.fraction.padEnd(width, '0')
  return lf === rf ? 0 : lf > rf ? 1 : -1
}

function weakerFinality(
  a?: TradeCandle['finality_status'],
  b?: TradeCandle['finality_status'],
): TradeCandle['finality_status'] {
  if (!a) return b
  if (!b) return a
  return FINALITY_RANK[b] < FINALITY_RANK[a] ? b : a
}

/** Aggregate a complete set of sparse 1-minute candles into UTC-aligned target buckets. */
export function aggregateCandles(source: readonly TradeCandle[], interval: CandleInterval): TradeCandle[] {
  const seconds = intervalSeconds(interval)
  const sorted = source
    .map(candle => ({ candle, at: bucketMillis(candle) }))
    .filter((item): item is { candle: TradeCandle; at: number } => item.at !== undefined)
    .sort((a, b) => a.at - b.at)

  const result: TradeCandle[] = []
  for (const { candle, at } of sorted) {
    const bucket = Math.floor(at / (seconds * 1_000)) * seconds * 1_000
    const bucketISO = new Date(bucket).toISOString()
    const current = result[result.length - 1]
    if (!current || current.bucket !== bucketISO) {
      result.push({ ...candle, bucket: bucketISO, interval_sec: seconds })
      continue
    }
    if (candle.high !== undefined && compareDecimal(candle.high, current.high) > 0) current.high = candle.high
    if (candle.low !== undefined && compareDecimal(candle.low, current.low) < 0) current.low = candle.low
    if (candle.close !== undefined) current.close = candle.close
    current.volume_shares = integerAdd(current.volume_shares, candle.volume_shares)
    current.volume_payment = integerAdd(current.volume_payment, candle.volume_payment)
    current.buy_volume_shares = integerAdd(current.buy_volume_shares, candle.buy_volume_shares)
    current.sell_volume_shares = integerAdd(current.sell_volume_shares, candle.sell_volume_shares)
    current.buy_volume_payment = integerAdd(current.buy_volume_payment, candle.buy_volume_payment)
    current.sell_volume_payment = integerAdd(current.sell_volume_payment, candle.sell_volume_payment)
    current.trade_count = (current.trade_count ?? 0) + (candle.trade_count ?? 0)
    const finality = weakerFinality(current.finality_status, candle.finality_status)
    if (finality !== undefined) current.finality_status = finality
    current.is_closed = Boolean(current.is_closed && candle.is_closed)
    current.synthetic = Boolean(current.synthetic && candle.synthetic)
  }
  return result
}

export interface FillCandleGapsOptions {
  interval: CandleInterval
  from: string
  to: string
  seed?: TradeCandle
  limit?: number
  now?: string
}

/** Fill target buckets with flat, zero-volume display candles. No seed means no
 * values are invented before the first real trade. */
export function fillCandleGaps(
  source: readonly TradeCandle[],
  options: FillCandleGapsOptions,
): TradeCandle[] {
  const seconds = intervalSeconds(options.interval)
  const step = seconds * 1_000
  const from = Date.parse(options.from)
  const to = Date.parse(options.to)
  const now = options.now ? Date.parse(options.now) : Date.now()
  if (!Number.isFinite(from) || !Number.isFinite(to) || from >= to) {
    throw new TypeError('from and to must be valid increasing timestamps')
  }
  const start = Math.floor(from / step) * step
  const byBucket = new Map<number, TradeCandle>()
  for (const candle of source) {
    const at = bucketMillis(candle)
    if (at !== undefined) byBucket.set(Math.floor(at / step) * step, candle)
  }
  const output: TradeCandle[] = []
  let previous = options.seed
  const limit = options.limit ?? 2_000
  for (let bucket = start; bucket < to && output.length < limit; bucket += step) {
    const real = byBucket.get(bucket)
    if (real) {
      output.push(real)
      previous = real
      continue
    }
    if (!previous?.close) continue
    const close = previous.close
    const synthetic: TradeCandle = {
      ...(previous.chain_id === undefined ? {} : { chain_id: previous.chain_id }),
      ...(previous.deployment_id === undefined ? {} : { deployment_id: previous.deployment_id }),
      ...(previous.order_id === undefined ? {} : { order_id: previous.order_id }),
      bucket: new Date(bucket).toISOString(),
      interval_sec: seconds,
      open: close,
      high: close,
      low: close,
      close,
      volume_shares: '0',
      volume_payment: '0',
      buy_volume_shares: '0',
      sell_volume_shares: '0',
      buy_volume_payment: '0',
      sell_volume_payment: '0',
      trade_count: 0,
      ...(previous.finality_status === undefined ? {} : { finality_status: previous.finality_status }),
      is_closed: bucket + step <= now,
      synthetic: true,
    }
    output.push(synthetic)
    previous = synthetic
  }
  return output
}

/** Merge full candle updates idempotently. WebSocket updates replace the same
 * minute instead of adding its volume twice. */
export function mergeCandleUpdates(
  current: readonly TradeCandle[],
  updates: readonly TradeCandle[],
): TradeCandle[] {
  const key = (candle: TradeCandle) =>
    `${candle.deployment_id ?? ''}:${candle.order_id ?? ''}:${candle.interval_sec ?? 60}:${bucketMillis(candle) ?? candle.bucket ?? ''}`
  const merged = new Map<string, TradeCandle>()
  for (const candle of current) merged.set(key(candle), candle)
  for (const candle of updates) merged.set(key(candle), candle)
  return [...merged.values()].sort((a, b) => (bucketMillis(a) ?? 0) - (bucketMillis(b) ?? 0))
}

export interface PrepareChartCandlesOptions extends FillCandleGapsOptions {}

/** Offline helper for callers that already own a complete sparse 1m window. */
export function prepareChartCandles(
  source1m: readonly TradeCandle[],
  options: PrepareChartCandlesOptions,
): TradeCandle[] {
  return fillCandleGaps(aggregateCandles(source1m, options.interval), options)
}
