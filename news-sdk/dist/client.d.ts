import { type HttpClientConfig } from './http.js';
import type { ContentListResponse, ContentResponse, GetPublishedContentQuery, GetPublishedFeedQuery, ListPublishedContentsQuery, PublicFeedResponse } from './types.js';
export type NewsSdkConfig = HttpClientConfig;
/** User-facing NEWS client: published contents + feeds only. Admin/editorial writes excluded. */
export declare class NewsSdk {
    private readonly config;
    constructor(config: NewsSdkConfig);
    listPublishedContents(query?: ListPublishedContentsQuery): Promise<ContentListResponse>;
    getPublishedContent(contentId: string, query?: GetPublishedContentQuery): Promise<ContentResponse>;
    getPublishedFeed(feedKey: string, query?: GetPublishedFeedQuery): Promise<PublicFeedResponse>;
}
export declare const createNewsSdk: (config: NewsSdkConfig) => NewsSdk;
