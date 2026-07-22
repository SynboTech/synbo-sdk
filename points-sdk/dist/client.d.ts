import { type HttpClientConfig } from './http.js';
import type { PointsAccount, PointsLedgerPage, PointsLedgerQuery } from './types.js';
export type PointsSdkConfig = HttpClientConfig;
/** User-facing Points REST client. Admin and internal event APIs are intentionally excluded. */
export declare class PointsSdk {
    private readonly config;
    constructor(config: PointsSdkConfig);
    getMyAccount(accessToken?: string): Promise<PointsAccount>;
    getMyLedger(query?: PointsLedgerQuery, accessToken?: string): Promise<PointsLedgerPage>;
    private request;
}
export declare function createPointsSdk(config: PointsSdkConfig): PointsSdk;
