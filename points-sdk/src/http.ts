export type HttpClientConfig = {
  baseUrl: string;
  timeoutMs?: number;
  retries?: number;
  getAccessToken?: () => Promise<string | undefined>;
  onUnauthorized?: () => Promise<string | undefined>;
};

export class HttpError extends Error {
  constructor(readonly code: string, message: string, readonly status?: number) {
    super(message);
    this.name = 'HttpError';
  }
}

const retryableStatuses = new Set([408, 429, 500, 502, 503, 504]);

export async function requestJSON<T>(config: HttpClientConfig, path: string, accessToken?: string): Promise<T> {
  const retries = Math.max(0, config.retries ?? 1);
  let token = accessToken ?? (await config.getAccessToken?.());
  let refreshed = false;
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const response = await fetchWithTimeout(`${config.baseUrl.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`, {
        headers: {Accept: 'application/json', ...(token ? {Authorization: `Bearer ${token}`} : {})},
      }, config.timeoutMs ?? 15000);
      if (response.status === 401 && config.onUnauthorized && !refreshed) {
        refreshed = true;
        const next = await config.onUnauthorized();
        if (next && next !== token) {
          token = next;
          attempt -= 1;
          continue;
        }
      }
      if (!response.ok) {
        const body = await readBody(response);
        const apiError = body && typeof body === 'object' && 'error' in body ? (body as {error?: {code?: string; message?: string}}).error : body as {code?: string; message?: string} | undefined;
        throw new HttpError(apiError?.code || `HTTP_${response.status}`, apiError?.message || `Points API ${response.status}`, response.status);
      }
      const body = await readBody(response);
      if (body === undefined) throw new HttpError('INVALID_JSON', 'Empty JSON response', response.status);
      return body as T;
    } catch (error) {
      lastError = error;
      if (error instanceof HttpError && error.status && !retryableStatuses.has(error.status)) break;
      if (attempt >= retries) break;
      await new Promise(resolve => setTimeout(resolve, 250 * 2 ** attempt));
    }
  }
  if (lastError instanceof HttpError) throw lastError;
  throw new HttpError('NETWORK_ERROR', lastError instanceof Error ? lastError.message : 'Points network error');
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {...init, signal: controller.signal});
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') throw new HttpError('REQUEST_TIMEOUT', 'Points request timed out');
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text.trim()) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError('INVALID_JSON', 'Invalid JSON response', response.status);
  }
}
