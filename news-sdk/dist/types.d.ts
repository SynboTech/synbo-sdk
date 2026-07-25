import type { components } from './generated/openapi.js';
export type Schemas = components['schemas'];
export type ContentType = Schemas['ContentType'];
export type ContentResponse = Schemas['ContentResponse'];
export type ContentListResponse = Schemas['ContentListResponse'];
export type PublicFeedResponse = Schemas['PublicFeedResponse'];
export type ListPublishedContentsQuery = {
    locale?: string;
    channel?: string;
    type?: ContentType;
    tag?: string;
    q?: string;
    publishedAfter?: string;
    publishedBefore?: string;
    cursor?: string;
    limit?: number;
};
export type GetPublishedContentQuery = {
    locale?: string;
};
export type GetPublishedFeedQuery = {
    locale?: string;
    cursor?: string;
    limit?: number;
};
