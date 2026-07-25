export class ApiError extends Error {
  readonly status: number
  readonly code: string | undefined
  readonly details?: unknown
  readonly requestId: string | undefined
  readonly body?: unknown

  constructor(
    message: string,
    options: {
      status: number
      code?: string
      details?: unknown
      requestId?: string
      body?: unknown
    },
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = options.status
    this.code = options.code
    this.details = options.details
    this.requestId = options.requestId
    this.body = options.body
  }
}

export class TimeoutError extends Error {
  readonly timeoutMs: number

  constructor(timeoutMs: number) {
    super(`Request timed out after ${timeoutMs}ms`)
    this.name = 'TimeoutError'
    this.timeoutMs = timeoutMs
  }
}
