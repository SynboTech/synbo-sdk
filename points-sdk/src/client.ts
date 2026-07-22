import {toPointsApiError} from './errors.js';
import {requestJSON, type HttpClientConfig} from './http.js';
import type {PointsAccount, PointsLedgerPage, PointsLedgerQuery} from './types.js';

export type PointsSdkConfig = HttpClientConfig;

/** User-facing Points REST client. Admin and internal event APIs are intentionally excluded. */
export class PointsSdk {
  constructor(private readonly config: PointsSdkConfig) {}

  getMyAccount(accessToken?: string): Promise<PointsAccount> {
    return this.request('/points-api/v1/me', accessToken);
  }

  getMyLedger(query: PointsLedgerQuery = {}, accessToken?: string): Promise<PointsLedgerPage> {
    const params = new URLSearchParams();
    if (query.cursor) params.set('cursor', query.cursor);
    if (query.limit !== undefined) params.set('limit', String(Math.min(100, Math.max(1, query.limit))));
    const queryString = params.toString();
    const suffix = queryString ? `?${queryString}` : '';
    return this.request(`/points-api/v1/me/ledger${suffix}`, accessToken);
  }

  private async request<T>(path: string, accessToken?: string): Promise<T> {
    try {
      return await requestJSON<T>(this.config, path, accessToken);
    } catch (error) {
      throw toPointsApiError(error);
    }
  }
}

export function createPointsSdk(config: PointsSdkConfig): PointsSdk {
  return new PointsSdk(config);
}
