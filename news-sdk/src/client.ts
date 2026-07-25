import {requestJSON, type HttpClientConfig} from './http.js';
import type {
  ContentListResponse,
  ContentResponse,
  GetPublishedContentQuery,
  GetPublishedFeedQuery,
  ListPublishedContentsQuery,
  PublicFeedResponse,
} from './types.js';

export type NewsSdkConfig = HttpClientConfig;

/** User-facing NEWS client: published contents + feeds only. Admin/editorial writes excluded. */
export class NewsSdk {
  constructor(private readonly config: NewsSdkConfig) {}

  listPublishedContents(query: ListPublishedContentsQuery = {}): Promise<ContentListResponse> {
    return requestJSON(this.config, '/api/v1/contents', {query: {...query}});
  }

  getPublishedContent(contentId: string, query: GetPublishedContentQuery = {}): Promise<ContentResponse> {
    return requestJSON(this.config, `/api/v1/contents/${encodeURIComponent(contentId)}`, {
      query: {...query},
    });
  }

  getPublishedFeed(feedKey: string, query: GetPublishedFeedQuery = {}): Promise<PublicFeedResponse> {
    return requestJSON(this.config, `/api/v1/feeds/${encodeURIComponent(feedKey)}`, {
      query: {...query},
    });
  }
}

export const createNewsSdk = (config: NewsSdkConfig) => new NewsSdk(config);
