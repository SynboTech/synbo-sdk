export type HttpClientConfig = {
  /** NEWS origin, e.g. `https://news.example.com` (paths already include `/api/v1`). */
  baseUrl: string;
  /** Trusted platform id (`X-Synbo-Platform` / `platform` query). */
  platform: string;
  /** Optional service bearer token. */
  getServiceToken?: () => Promise<string | undefined> | string | undefined;
  timeoutMs?: number;
  retries?: number;
};

export class NewsApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status?: number,
    readonly requestId?: string,
  ) {
    super(message);
    this.name = 'NewsApiError';
  }
}

const retryableStatuses = new Set([408, 429, 500, 502, 503, 504]);

export type RequestOptions = {
  method?: string;
  query?: Record<string, string | number | boolean | undefined>;
  headers?: Record<string, string | undefined>;
};

type FlatError = {
  code?: string;
  message?: string;
  requestId?: string;
};

function parseFlatError(payload: unknown): FlatError {
  if (!payload || typeof payload !== 'object') return {};
  const body = payload as FlatError;
  return {
    code: typeof body.code === 'string' ? body.code : undefined,
    message: typeof body.message === 'string' ? body.message : undefined,
    requestId: typeof body.requestId === 'string' ? body.requestId : undefined,
  };
}

export async function requestJSON<T>(
  config: HttpClientConfig,
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const retries = Math.max(0, config.retries ?? 1);
  let last: unknown;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const token = await config.getServiceToken?.();
      const params = new URLSearchParams();
      params.set('platform', config.platform);
      for (const [k, v] of Object.entries(options.query ?? {})) {
        if (v !== undefined && v !== '') params.set(k, String(v));
      }
      const url = `${config.baseUrl.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}?${params}`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), config.timeoutMs ?? 15000);
      const headers: Record<string, string> = {
        Accept: 'application/json',
        'X-Synbo-Platform': config.platform,
      };
      if (token) headers.Authorization = `Bearer ${token}`;
      for (const [k, v] of Object.entries(options.headers ?? {})) {
        if (v !== undefined) headers[k] = v;
      }
      let response: Response;
      try {
        response = await fetch(url, {
          method: options.method ?? 'GET',
          signal: controller.signal,
          headers,
        });
      } finally {
        clearTimeout(timeout);
      }
      const text = await response.text();
      let payload: unknown;
      try {
        payload = text ? JSON.parse(text) : undefined;
      } catch {
        throw new NewsApiError('INVALID_JSON', 'Invalid NEWS response', response.status);
      }
      if (!response.ok) {
        const err = parseFlatError(payload);
        throw new NewsApiError(
          err.code || `HTTP_${response.status}`,
          err.message || `NEWS API ${response.status}`,
          response.status,
          err.requestId ?? response.headers.get('X-Request-ID') ?? undefined,
        );
      }
      return payload as T;
    } catch (error) {
      last = error;
      const shouldRetry =
        attempt < retries &&
        (!(error instanceof NewsApiError) ||
          (error.status !== undefined && retryableStatuses.has(error.status)));
      if (!shouldRetry) break;
      await new Promise(r => setTimeout(r, 250 * 2 ** attempt));
    }
  }
  if (last instanceof NewsApiError) throw last;
  throw new NewsApiError('NEWS_NETWORK_ERROR', last instanceof Error ? last.message : 'NEWS network error');
}
