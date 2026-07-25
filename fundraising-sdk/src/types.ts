import type { components, operations, paths } from './generated/openapi.js'

export type { components, operations, paths }

export type Schema<Name extends keyof components['schemas']> = components['schemas'][Name]

export type Order = Schema<'Order'>
export type ContractEvent = Schema<'ContractEvent'>
export type Position = Schema<'UserPosition'>
export type TradeCandle = Schema<'TradeCandle'>
export type CheckSnapshot = Schema<'CheckSnapshot'>
export type OrderMetadata = Schema<'OrderMetadata'>
export type ProjectBasic = Schema<'ProjectBasic'>
export type FinancingProposal = Schema<'FinancingProposal'>
export type MarketTicker = Schema<'MarketTicker'>
export type CandleInterval = Schema<'CandleInterval'>
export type CandleListResponse = Schema<'CandleListResponse'>
export type ContractVersion = Schema<'ContractVersion'>
export type ContractDeployment = Schema<'ContractDeployment'>
export type ContractDeploymentInput = Schema<'ContractDeploymentInput'>
export type ValidationResult = Schema<'ValidationResult'>
export type DeploymentState = Schema<'DeploymentStateResponse'>
export type AdminUser = Schema<'AdminUser'>

export interface LoginResponse {
  token?: string
  expires_in?: number
  user?: AdminUser
}

export type EventQuery = NonNullable<
  operations['getDeploymentOrderEvents']['parameters']['query']
>
export type TradeQuery = NonNullable<
  operations['getDeploymentOrderTrades']['parameters']['query']
>
export type PositionQuery = NonNullable<
  operations['getDeploymentOrderPositions']['parameters']['query']
>
export type CandleQuery = NonNullable<
  operations['getDeploymentOrderCandles']['parameters']['query']
>

export type CandleGapPolicy = 'none' | 'previous-close'

export interface ChartCandleQuery {
  interval?: CandleInterval
  from?: string
  to?: string
  limit?: number
  gapPolicy?: CandleGapPolicy
  includeProvisional?: boolean
}
export interface CheckHistoryQuery {
  from?: string
  to?: string
  limit?: number
}

export interface CheckHistoryResponse {
  data: CheckSnapshot[]
}
export interface MarketTickerResponse {
  data: MarketTicker[]
}
export type ResyncInput = NonNullable<
  operations['postAdminSyncResync']['requestBody']
>['content']['application/json']

export interface Page<T> {
  data: T[]
  meta?: Schema<'PaginationMeta'>
}

export type QueryValue = string | number | boolean | null | undefined

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  query?: Record<string, QueryValue>
  body?: unknown
  headers?: HeadersInit
  signal?: AbortSignal
  auth?: boolean
  retries?: number
}

export interface ClientConfig {
  baseUrl: string
  accessToken?: string
  getAccessToken?: () => string | undefined | Promise<string | undefined>
  fetch?: typeof globalThis.fetch
  headers?: HeadersInit
  timeoutMs?: number
  retries?: number
}
