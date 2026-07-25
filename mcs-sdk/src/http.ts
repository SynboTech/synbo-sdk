export type HttpClientConfig = {
  /** MCS base URL including `/v1`, e.g. `https://translation.example.com/v1`. */
  baseUrl: string;
  /** Project API key (`X-API-Key`). */
  apiKey: string;
  timeoutMs?: number;
  /** Network retries for safe/idempotent calls. Mutating calls only retry when Idempotency-Key is present. */
  retries?: number;
  /** Optional fixed request id header. */
  getRequestId?: () => string | undefined;
};

export class McsApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status?: number,
    readonly requestId?: string,
    readonly retryable?: boolean,
  ) {
    super(message);
    this.name = 'McsApiError';
  }
}

export type RequestResult<T> = {
  data: T;
  etag?: string;
  retryAfter?: number;
  status: number;
  notModified?: boolean;
};

const retryableStatuses = new Set([408, 429, 500, 502, 503, 504]);

export type RequestOptions = {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | undefined>;
  /** When true, 304 returns `{notModified:true}` instead of throwing. */
  allowNotModified?: boolean;
};

type FlatError = {
  code?: string;
  message?: string;
  request_id?: string;
  retryable?: boolean;
};

function parseFlatError(payload: unknown): FlatError {
  if (!payload || typeof payload !== 'object') return {};
  const body = payload as FlatError;
  return {
    code: typeof body.code === 'string' ? body.code : undefined,
    message: typeof body.message === 'string' ? body.message : undefined,
    request_id: typeof body.request_id === 'string' ? body.request_id : undefined,
    retryable: typeof body.retryable === 'boolean' ? body.retryable : undefined,
  };
}

function isMutating(method: string): boolean {
  return method !== 'GET' && method !== 'HEAD';
}

export async function requestJSON<T>(
  config: HttpClientConfig,
  path: string,
  options: RequestOptions = {},
): Promise<RequestResult<T>> {
  const method = (options.method ?? 'GET').toUpperCase();
  const hasIdempotency = Boolean(options.headers?.['Idempotency-Key']);
  const allowRetry = !isMutating(method) || hasIdempotency;
  const retries = allowRetry ? Math.max(0, config.retries ?? 1) : 0;
  let last: unknown;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), config.timeoutMs ?? 15000);
      const headers: Record<string, string> = {
        Accept: 'application/json',
        'X-API-Key': config.apiKey,
      };
      const requestId = config.getRequestId?.();
      if (requestId) headers['X-Request-ID'] = requestId;
      if (options.body !== undefined) headers['Content-Type'] = 'application/json';
      for (const [k, v] of Object.entries(options.headers ?? {})) {
        if (v !== undefined) headers[k] = v;
      }
      let response: Response;
      try {
        response = await fetch(
          `${config.baseUrl.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`,
          {
            method,
            signal: controller.signal,
            headers,
            body: options.body === undefined ? undefined : JSON.stringify(options.body),
          },
        );
      } finally {
        clearTimeout(timeout);
      }

      if (response.status === 304 && options.allowNotModified) {
        return {
          data: undefined as T,
          status: 304,
          notModified: true,
          etag: response.headers.get('ETag') ?? undefined,
        };
      }
      if (response.status === 204) {
        return {data: undefined as T, status: 204, etag: response.headers.get('ETag') ?? undefined};
      }

      const text = await response.text();
      let payload: unknown;
      try {
        payload = text ? JSON.parse(text) : undefined;
      } catch {
        throw new McsApiError('INVALID_JSON', 'Invalid MCS response', response.status);
      }
      if (!response.ok) {
        const err = parseFlatError(payload);
        throw new McsApiError(
          err.code || `HTTP_${response.status}`,
          err.message || `MCS API ${response.status}`,
          response.status,
          err.request_id,
          err.retryable,
        );
      }
      const retryAfterRaw = response.headers.get('Retry-After');
      return {
        data: payload as T,
        status: response.status,
        etag: response.headers.get('ETag') ?? undefined,
        retryAfter: retryAfterRaw ? Number(retryAfterRaw) : undefined,
      };
    } catch (error) {
      last = error;
      const shouldRetry =
        allowRetry &&
        attempt < retries &&
        (!(error instanceof McsApiError) ||
          error.retryable === true ||
          (error.status !== undefined && retryableStatuses.has(error.status)));
      if (!shouldRetry) break;
      await new Promise(r => setTimeout(r, 250 * 2 ** attempt));
    }
  }
  if (last instanceof McsApiError) throw last;
  throw new McsApiError('MCS_NETWORK_ERROR', last instanceof Error ? last.message : 'MCS network error');
}
