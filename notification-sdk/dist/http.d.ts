export type HttpClientConfig = {
    baseUrl: string;
    timeoutMs?: number;
    retries?: number;
    getAccessToken?: () => Promise<string | undefined>;
    onUnauthorized?: () => Promise<string | undefined>;
};
export declare class HttpError extends Error {
    readonly code: string;
    readonly status?: number | undefined;
    constructor(code: string, message: string, status?: number | undefined);
}
export declare function requestJSON<T>(config: HttpClientConfig, path: string, method?: string, body?: unknown, accessToken?: string): Promise<T>;
