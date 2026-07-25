export class McsApiError extends Error {
    code;
    status;
    requestId;
    retryable;
    constructor(code, message, status, requestId, retryable) {
        super(message);
        this.code = code;
        this.status = status;
        this.requestId = requestId;
        this.retryable = retryable;
        this.name = 'McsApiError';
    }
}
const retryableStatuses = new Set([408, 429, 500, 502, 503, 504]);
function parseFlatError(payload) {
    if (!payload || typeof payload !== 'object')
        return {};
    const body = payload;
    return {
        code: typeof body.code === 'string' ? body.code : undefined,
        message: typeof body.message === 'string' ? body.message : undefined,
        request_id: typeof body.request_id === 'string' ? body.request_id : undefined,
        retryable: typeof body.retryable === 'boolean' ? body.retryable : undefined,
    };
}
function isMutating(method) {
    return method !== 'GET' && method !== 'HEAD';
}
export async function requestJSON(config, path, options = {}) {
    const method = (options.method ?? 'GET').toUpperCase();
    const hasIdempotency = Boolean(options.headers?.['Idempotency-Key']);
    const allowRetry = !isMutating(method) || hasIdempotency;
    const retries = allowRetry ? Math.max(0, config.retries ?? 1) : 0;
    let last;
    for (let attempt = 0; attempt <= retries; attempt += 1) {
        try {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), config.timeoutMs ?? 15000);
            const headers = {
                Accept: 'application/json',
                'X-API-Key': config.apiKey,
            };
            const requestId = config.getRequestId?.();
            if (requestId)
                headers['X-Request-ID'] = requestId;
            if (options.body !== undefined)
                headers['Content-Type'] = 'application/json';
            for (const [k, v] of Object.entries(options.headers ?? {})) {
                if (v !== undefined)
                    headers[k] = v;
            }
            let response;
            try {
                response = await fetch(`${config.baseUrl.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`, {
                    method,
                    signal: controller.signal,
                    headers,
                    body: options.body === undefined ? undefined : JSON.stringify(options.body),
                });
            }
            finally {
                clearTimeout(timeout);
            }
            if (response.status === 304 && options.allowNotModified) {
                return {
                    data: undefined,
                    status: 304,
                    notModified: true,
                    etag: response.headers.get('ETag') ?? undefined,
                };
            }
            if (response.status === 204) {
                return { data: undefined, status: 204, etag: response.headers.get('ETag') ?? undefined };
            }
            const text = await response.text();
            let payload;
            try {
                payload = text ? JSON.parse(text) : undefined;
            }
            catch {
                throw new McsApiError('INVALID_JSON', 'Invalid MCS response', response.status);
            }
            if (!response.ok) {
                const err = parseFlatError(payload);
                throw new McsApiError(err.code || `HTTP_${response.status}`, err.message || `MCS API ${response.status}`, response.status, err.request_id, err.retryable);
            }
            const retryAfterRaw = response.headers.get('Retry-After');
            return {
                data: payload,
                status: response.status,
                etag: response.headers.get('ETag') ?? undefined,
                retryAfter: retryAfterRaw ? Number(retryAfterRaw) : undefined,
            };
        }
        catch (error) {
            last = error;
            const shouldRetry = allowRetry &&
                attempt < retries &&
                (!(error instanceof McsApiError) ||
                    error.retryable === true ||
                    (error.status !== undefined && retryableStatuses.has(error.status)));
            if (!shouldRetry)
                break;
            await new Promise(r => setTimeout(r, 250 * 2 ** attempt));
        }
    }
    if (last instanceof McsApiError)
        throw last;
    throw new McsApiError('MCS_NETWORK_ERROR', last instanceof Error ? last.message : 'MCS network error');
}
