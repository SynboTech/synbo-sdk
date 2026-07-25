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
export declare class NewsApiError extends Error {
    readonly code: string;
    readonly status?: number | undefined;
    readonly requestId?: string | undefined;
    constructor(code: string, message: string, status?: number | undefined, requestId?: string | undefined);
}
export type RequestOptions = {
    method?: string;
    query?: Record<string, string | number | boolean | undefined>;
    headers?: Record<string, string | undefined>;
};
export declare function requestJSON<T>(config: HttpClientConfig, path: string, options?: RequestOptions): Promise<T>;
