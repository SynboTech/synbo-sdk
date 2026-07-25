export class NewsApiError extends Error {
    code;
    status;
    requestId;
    constructor(code, message, status, requestId) {
        super(message);
        this.code = code;
        this.status = status;
        this.requestId = requestId;
        this.name = 'NewsApiError';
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
        requestId: typeof body.requestId === 'string' ? body.requestId : undefined,
    };
}
export async function requestJSON(config, path, options = {}) {
    const retries = Math.max(0, config.retries ?? 1);
    let last;
    for (let attempt = 0; attempt <= retries; attempt += 1) {
        try {
            const token = await config.getServiceToken?.();
            const params = new URLSearchParams();
            params.set('platform', config.platform);
            for (const [k, v] of Object.entries(options.query ?? {})) {
                if (v !== undefined && v !== '')
                    params.set(k, String(v));
            }
            const url = `${config.baseUrl.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}?${params}`;
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), config.timeoutMs ?? 15000);
            const headers = {
                Accept: 'application/json',
                'X-Synbo-Platform': config.platform,
            };
            if (token)
                headers.Authorization = `Bearer ${token}`;
            for (const [k, v] of Object.entries(options.headers ?? {})) {
                if (v !== undefined)
                    headers[k] = v;
            }
            let response;
            try {
                response = await fetch(url, {
                    method: options.method ?? 'GET',
                    signal: controller.signal,
                    headers,
                });
            }
            finally {
                clearTimeout(timeout);
            }
            const text = await response.text();
            let payload;
            try {
                payload = text ? JSON.parse(text) : undefined;
            }
            catch {
                throw new NewsApiError('INVALID_JSON', 'Invalid NEWS response', response.status);
            }
            if (!response.ok) {
                const err = parseFlatError(payload);
                throw new NewsApiError(err.code || `HTTP_${response.status}`, err.message || `NEWS API ${response.status}`, response.status, err.requestId ?? response.headers.get('X-Request-ID') ?? undefined);
            }
            return payload;
        }
        catch (error) {
            last = error;
            const shouldRetry = attempt < retries &&
                (!(error instanceof NewsApiError) ||
                    (error.status !== undefined && retryableStatuses.has(error.status)));
            if (!shouldRetry)
                break;
            await new Promise(r => setTimeout(r, 250 * 2 ** attempt));
        }
    }
    if (last instanceof NewsApiError)
        throw last;
    throw new NewsApiError('NEWS_NETWORK_ERROR', last instanceof Error ? last.message : 'NEWS network error');
}
