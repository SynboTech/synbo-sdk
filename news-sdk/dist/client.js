import { requestJSON } from './http.js';
/** User-facing NEWS client: published contents + feeds only. Admin/editorial writes excluded. */
export class NewsSdk {
    config;
    constructor(config) {
        this.config = config;
    }
    listPublishedContents(query = {}) {
        return requestJSON(this.config, '/api/v1/contents', { query: { ...query } });
    }
    getPublishedContent(contentId, query = {}) {
        return requestJSON(this.config, `/api/v1/contents/${encodeURIComponent(contentId)}`, {
            query: { ...query },
        });
    }
    getPublishedFeed(feedKey, query = {}) {
        return requestJSON(this.config, `/api/v1/feeds/${encodeURIComponent(feedKey)}`, {
            query: { ...query },
        });
    }
}
export const createNewsSdk = (config) => new NewsSdk(config);
