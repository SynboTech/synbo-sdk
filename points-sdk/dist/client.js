import { toPointsApiError } from './errors.js';
import { requestJSON } from './http.js';
/** User-facing Points REST client. Admin and internal event APIs are intentionally excluded. */
export class PointsSdk {
    constructor(config) {
        this.config = config;
    }
    getMyAccount(accessToken) {
        return this.request('/points-api/v1/me', accessToken);
    }
    getMyLedger(query = {}, accessToken) {
        const params = new URLSearchParams();
        if (query.cursor)
            params.set('cursor', query.cursor);
        if (query.limit !== undefined)
            params.set('limit', String(Math.min(100, Math.max(1, query.limit))));
        const queryString = params.toString();
        const suffix = queryString ? `?${queryString}` : '';
        return this.request(`/points-api/v1/me/ledger${suffix}`, accessToken);
    }
    async request(path, accessToken) {
        try {
            return await requestJSON(this.config, path, accessToken);
        }
        catch (error) {
            throw toPointsApiError(error);
        }
    }
}
export function createPointsSdk(config) {
    return new PointsSdk(config);
}
