export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type HttpClientConfig = {
  baseUrl: string;
  timeoutMs?: number;
  retries?: number;
  getAccessToken?: () => Promise<string | undefined>;
  onUnauthorized?: () => Promise<string | undefined>;
};

export type HttpRequestOptions = {
  method?: HttpMethod | string;
  body?: unknown;
  accessToken?: string;
  headers?: Record<string, string>;
  signal?: AbortSignal;
};

export class HttpError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status?: number,
    readonly details?: unknown,
    readonly requestId?: string,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

type ApiErrorBody = {
  code?: string;
  message?: string;
  details?: unknown;
  requestId?: string;
};

const defaultTimeoutMs = 15000;
const retryableStatuses = new Set([408, 429, 500, 502, 503, 504]);

export async function requestJSON<T>(
  config: HttpClientConfig,
  path: string,
  options: HttpRequestOptions = {},
): Promise<T> {
  const retries = Math.max(0, config.retries ?? 1);
  let lastError: unknown;
  let token = options.accessToken ?? (await config.getAccessToken?.());
  let unauthorizedRetried = false;
  let attempt = 0;

  while (attempt <= retries) {
    try {
      const response = await fetchWithTimeout(
        joinUrl(config.baseUrl, path),
        {
          method: options.method ?? 'GET',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            ...options.headers,
            ...(token ? {Authorization: `Bearer ${token}`} : {}),
          },
          body: options.body ? JSON.stringify(options.body) : undefined,
        },
        config.timeoutMs ?? defaultTimeoutMs,
        options.signal,
      );

      if (response.status === 401 && config.onUnauthorized && !unauthorizedRetried) {
        unauthorizedRetried = true;
        const refreshed = await config.onUnauthorized();
        if (refreshed && refreshed !== token) {
          token = refreshed;
          continue;
        }
      }

      if (!response.ok) {
        const body = await readErrorBody(response);
        throw new HttpError(
          body?.code?.trim() || `HTTP_${response.status}`,
          body?.message ?? `API ${response.status}`,
          response.status,
          body?.details ?? body,
          body?.requestId,
        );
      }

      if (response.status === 204) {
        return undefined as T;
      }
      const data = await readJsonBody<T>(response);
      if (data === undefined) {
        throw new HttpError('INVALID_JSON', 'Empty JSON response', response.status);
      }
      return data;
    } catch (error) {
      lastError = error;
      if (!shouldRetry(error, attempt, retries)) {
        break;
      }
      await delay(250 * 2 ** attempt);
      attempt += 1;
    }
  }

  if (lastError instanceof HttpError) {
    throw lastError;
  }
  if (lastError instanceof SyntaxError) {
    throw new HttpError('INVALID_JSON', lastError.message || 'Unexpected end of JSON input');
  }
  if (isAbortError(lastError)) {
    throw new HttpError('REQUEST_ABORTED', 'Request aborted');
  }
  throw new HttpError(
    'NETWORK_ERROR',
    lastError instanceof Error ? lastError.message : 'Network request failed',
  );
}

function joinUrl(baseUrl: string, path: string) {
  return `${baseUrl.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
  externalSignal?: AbortSignal,
): Promise<Response> {
  if (typeof AbortController === 'undefined') {
    return fetch(url, init);
  }
  const controller = new AbortController();
  let abortedByTimeout = false;
  const timeout = setTimeout(() => {
    abortedByTimeout = true;
    controller.abort();
  }, timeoutMs);
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, {once: true});
    }
  }
  try {
    return await fetch(url, {...init, signal: controller.signal});
  } catch (error) {
    if (isAbortError(error)) {
      throw new HttpError(
        abortedByTimeout ? 'REQUEST_TIMEOUT' : 'REQUEST_ABORTED',
        abortedByTimeout ? 'Request timed out' : 'Request aborted',
      );
    }
    throw error;
  } finally {
    clearTimeout(timeout);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

async function readErrorBody(response: Response): Promise<ApiErrorBody | undefined> {
  try {
    return await readJsonBody<ApiErrorBody>(response);
  } catch {
    return undefined;
  }
}

/** 空 body / 非法 JSON 不抛 SyntaxError，统一交给上层 HttpError。 */
async function readJsonBody<T>(response: Response): Promise<T | undefined> {
  const text = await response.text();
  const trimmed = text.trim();
  if (!trimmed) {
    return undefined;
  }
  try {
    return JSON.parse(trimmed) as T;
  } catch (error) {
    throw new HttpError(
      'INVALID_JSON',
      error instanceof Error ? error.message : 'Invalid JSON response',
      response.status,
      { raw: trimmed.slice(0, 200) },
    );
  }
}

function shouldRetry(error: unknown, attempt: number, retries: number) {
  if (attempt >= retries) {
    return false;
  }
  if (error instanceof HttpError && error.code === 'REQUEST_ABORTED') {
    return false;
  }
  if (isAbortError(error)) {
    return false;
  }
  if (error instanceof HttpError) {
    return error.status ? retryableStatuses.has(error.status) : true;
  }
  return true;
}

function isAbortError(error: unknown) {
  return error instanceof Error && error.name === 'AbortError';
}

function delay(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
