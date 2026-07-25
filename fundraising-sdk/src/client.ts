import { ApiError, TimeoutError } from './errors.js'
import type {
  CandleQuery,
  CandleListResponse,
  ChartCandleQuery,
  CheckHistoryQuery,
  CheckHistoryResponse,
  ClientConfig,
  ContractEvent,
  EventQuery,
  FinancingProposal,
  MarketTickerResponse,
  Order,
  OrderMetadata,
  Page,
  Position,
  PositionQuery,
  ProjectBasic,
  QueryValue,
  RequestOptions,
  TradeCandle,
  TradeQuery,
} from './types.js'

type ErrorBody = {
  error?: string
  message?: string
  code?: string
  details?: unknown
}

const RETRYABLE_STATUS = new Set([408, 425, 429, 500, 502, 503, 504])

function pathSegment(value: string | number): string {
  return encodeURIComponent(String(value))
}

function appendQuery(url: URL, query?: Record<string, QueryValue>): void {
  if (!query) return
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null) {
      url.searchParams.set(key, String(value))
    }
  }
}

function retryDelay(attempt: number, response?: Response): number {
  const retryAfter = response?.headers.get('retry-after')
  if (retryAfter) {
    const seconds = Number(retryAfter)
    if (Number.isFinite(seconds)) return Math.min(seconds * 1_000, 10_000)
  }
  return Math.min(100 * 2 ** attempt, 2_000)
}

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason)
      return
    }
    const onAbort = () => {
      clearTimeout(timer)
      reject(signal?.reason)
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

export class FundraisingClient {
  private readonly baseUrl: string
  private readonly fetchImpl: typeof globalThis.fetch
  private accessToken: string | undefined
  private readonly getAccessToken: ClientConfig['getAccessToken'] | undefined
  private readonly defaultHeaders: Headers
  private readonly timeoutMs: number
  private readonly retries: number

  constructor(config: ClientConfig) {
    if (!config.baseUrl) throw new TypeError('baseUrl is required')
    const fetchImpl = config.fetch ?? globalThis.fetch
    if (!fetchImpl) throw new TypeError('A Fetch API implementation is required')

    this.baseUrl = config.baseUrl.replace(/\/+$/, '')
    this.fetchImpl = fetchImpl
    this.accessToken = config.accessToken
    this.getAccessToken = config.getAccessToken
    this.defaultHeaders = new Headers(config.headers)
    this.timeoutMs = config.timeoutMs ?? 15_000
    this.retries = config.retries ?? 2
  }

  setAccessToken(token?: string): this {
    this.accessToken = token
    return this
  }

  async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    if (options.signal?.aborted) throw options.signal.reason
    const method = options.method ?? 'GET'
    const url = new URL(`${this.baseUrl}${path.startsWith('/') ? path : `/${path}`}`)
    appendQuery(url, options.query)

    const retries = method === 'GET' ? (options.retries ?? this.retries) : 0
    for (let attempt = 0; ; attempt += 1) {
      const timeoutController = new AbortController()
      const timeout = setTimeout(
        () => timeoutController.abort(new TimeoutError(this.timeoutMs)),
        this.timeoutMs,
      )
      const onAbort = () => timeoutController.abort(options.signal?.reason)
      options.signal?.addEventListener('abort', onAbort, { once: true })

      try {
        const headers = new Headers(this.defaultHeaders)
        new Headers(options.headers).forEach((value, key) => headers.set(key, value))
        if (options.body !== undefined && !headers.has('content-type')) {
          headers.set('content-type', 'application/json')
        }
        if (options.auth !== false) {
          const token = (await this.getAccessToken?.()) ?? this.accessToken
          if (token) headers.set('authorization', `Bearer ${token}`)
        }

        const requestInit: RequestInit = {
          method,
          headers,
          signal: timeoutController.signal,
          ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
        }
        const response = await this.fetchImpl(url, requestInit)

        if (!response.ok && attempt < retries && RETRYABLE_STATUS.has(response.status)) {
          await wait(retryDelay(attempt, response), options.signal)
          continue
        }

        const contentType = response.headers.get('content-type') ?? ''
        const body: unknown = response.status === 204
          ? undefined
          : contentType.includes('json')
            ? await response.json()
            : await response.text()

        if (!response.ok) {
          const error = typeof body === 'object' && body !== null ? body as ErrorBody : undefined
          const requestId = response.headers.get('x-request-id')
          throw new ApiError(
            error?.error ?? error?.message ?? `HTTP ${response.status}`,
            {
              status: response.status,
              ...(error?.code === undefined ? {} : { code: error.code }),
              ...(error?.details === undefined ? {} : { details: error.details }),
              ...(requestId === null ? {} : { requestId }),
              body,
            },
          )
        }
        return body as T
      } catch (error) {
        if (timeoutController.signal.aborted && timeoutController.signal.reason instanceof TimeoutError) {
          throw timeoutController.signal.reason
        }
        if (attempt >= retries || options.signal?.aborted || error instanceof ApiError) throw error
        await wait(retryDelay(attempt), options.signal)
      } finally {
        clearTimeout(timeout)
        options.signal?.removeEventListener('abort', onAbort)
      }
    }
  }

  async getOrder(deploymentId: number, orderId: number): Promise<Order> {
    const response = await this.request<{ data: Order }>(
      `/api/v1/deployments/${pathSegment(deploymentId)}/orders/${pathSegment(orderId)}`,
    )
    return response.data
  }

  async getOrderMetadata(deploymentId: number, orderId: number): Promise<OrderMetadata | null> {
    const response = await this.request<{ data: OrderMetadata | null }>(
      `/api/v1/deployments/${pathSegment(deploymentId)}/orders/${pathSegment(orderId)}/metadata`,
      { auth: false },
    )
    return response.data
  }

  async getOrderProjectBasics(deploymentId: number, orderId: number): Promise<ProjectBasic[]> {
    const response = await this.request<{ data: ProjectBasic[] }>(
      `/api/v1/deployments/${pathSegment(deploymentId)}/orders/${pathSegment(orderId)}/project-basics`,
      { auth: false },
    )
    return response.data ?? []
  }

  async getOrderFinancingProposals(deploymentId: number, orderId: number): Promise<FinancingProposal[]> {
    const response = await this.request<{ data: FinancingProposal[] }>(
      `/api/v1/deployments/${pathSegment(deploymentId)}/orders/${pathSegment(orderId)}/financing-proposals`,
      { auth: false },
    )
    return response.data ?? []
  }

  getOrderEvents(
    deploymentId: number,
    orderId: number,
    query: EventQuery = {},
  ): Promise<Page<ContractEvent>> {
    return this.request(
      `/api/v1/deployments/${pathSegment(deploymentId)}/orders/${pathSegment(orderId)}/events`,
      { query },
    )
  }

  getOrderTrades(
    deploymentId: number,
    orderId: number,
    query: TradeQuery = {},
  ): Promise<Page<ContractEvent>> {
    return this.request(
      `/api/v1/deployments/${pathSegment(deploymentId)}/orders/${pathSegment(orderId)}/trades`,
      { query },
    )
  }

  getOrderPositions(
    deploymentId: number,
    orderId: number,
    query: PositionQuery = {},
  ): Promise<Page<Position>> {
    return this.request(
      `/api/v1/deployments/${pathSegment(deploymentId)}/orders/${pathSegment(orderId)}/positions`,
      { query },
    )
  }

  getOrderCandles(
    deploymentId: number,
    orderId: number,
    query: CandleQuery = {},
  ): Promise<CandleListResponse> {
    return this.request(
      `/api/v1/deployments/${pathSegment(deploymentId)}/orders/${pathSegment(orderId)}/candles`,
      { query, auth: false },
    )
  }

  /** Chart-oriented query. Sparse storage stays authoritative on the server;
   * missing target buckets are filled only when gapPolicy requests it. */
  getChartCandles(
    deploymentId: number,
    orderId: number,
    query: ChartCandleQuery = {},
  ): Promise<CandleListResponse> {
    const candleQuery: CandleQuery = {
      ...(query.interval === undefined ? {} : { interval: query.interval }),
      ...(query.from === undefined ? {} : { from: query.from }),
      ...(query.to === undefined ? {} : { to: query.to }),
      ...(query.limit === undefined ? {} : { limit: query.limit }),
      fill_gaps: (query.gapPolicy ?? 'previous-close') === 'previous-close',
      ...(query.includeProvisional === undefined
        ? {}
        : { include_provisional: query.includeProvisional }),
    }
    return this.getOrderCandles(deploymentId, orderId, candleQuery)
  }

  getOrderCheckHistory(
    deploymentId: number,
    orderId: number,
    query: CheckHistoryQuery = {},
  ): Promise<CheckHistoryResponse> {
    const requestQuery = {
      ...(query.from === undefined ? {} : { from: query.from }),
      ...(query.to === undefined ? {} : { to: query.to }),
      ...(query.limit === undefined ? {} : { limit: query.limit }),
    }
    return this.request(
      `/api/v1/deployments/${pathSegment(deploymentId)}/orders/${pathSegment(orderId)}/check-history`,
      { query: requestQuery, auth: false },
    )
  }

  getMarketTickers(
    chainId: number,
    deploymentId: number,
    orderIds: number[],
  ): Promise<MarketTickerResponse> {
    return this.request('/api/v1/market/tickers', {
      query: {
        chain_id: chainId,
        deployment_id: deploymentId,
        order_ids: orderIds.join(','),
      },
      auth: false,
    })
  }

}
