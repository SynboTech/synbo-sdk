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
export declare class McsApiError extends Error {
    readonly code: string;
    readonly status?: number | undefined;
    readonly requestId?: string | undefined;
    readonly retryable?: boolean | undefined;
    constructor(code: string, message: string, status?: number | undefined, requestId?: string | undefined, retryable?: boolean | undefined);
}
export type RequestResult<T> = {
    data: T;
    etag?: string;
    retryAfter?: number;
    status: number;
    notModified?: boolean;
};
export type RequestOptions = {
    method?: string;
    body?: unknown;
    headers?: Record<string, string | undefined>;
    /** When true, 304 returns `{notModified:true}` instead of throwing. */
    allowNotModified?: boolean;
};
export declare function requestJSON<T>(config: HttpClientConfig, path: string, options?: RequestOptions): Promise<RequestResult<T>>;
