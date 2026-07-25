import { type HttpClientConfig, type RequestResult } from './http.js';
import type { BatchTranslationRef, BatchTranslationResponse, CallOptions, ContentResponse, CreateContentRequest, EditTranslationRequest, TranslationListResponse, TranslationResponse, UpdateContentRequest } from './types.js';
export type McsSdkConfig = HttpClientConfig;
/** Public integration client for Multilingual Content Service (`api/openapi.yaml`). Admin APIs excluded. */
export declare class McsSdk {
    private readonly config;
    constructor(config: McsSdkConfig);
    createContent(body: CreateContentRequest, options?: CallOptions): Promise<RequestResult<ContentResponse>>;
    getContent(contentType: string, externalContentId: string, options?: CallOptions): Promise<RequestResult<ContentResponse>>;
    updateContent(contentType: string, externalContentId: string, body: UpdateContentRequest, options?: CallOptions): Promise<RequestResult<ContentResponse>>;
    deleteContent(contentType: string, externalContentId: string, options?: CallOptions): Promise<RequestResult<void>>;
    listTranslations(contentType: string, externalContentId: string, options?: CallOptions): Promise<RequestResult<TranslationListResponse>>;
    getTranslation(contentType: string, externalContentId: string, language: string, options?: CallOptions): Promise<RequestResult<TranslationResponse>>;
    editTranslation(contentType: string, externalContentId: string, language: string, body: EditTranslationRequest, options?: CallOptions): Promise<RequestResult<TranslationResponse>>;
    requestTranslation(contentType: string, externalContentId: string, language: string, options?: CallOptions): Promise<RequestResult<TranslationResponse>>;
    undoTranslation(contentType: string, externalContentId: string, language: string, options?: CallOptions): Promise<RequestResult<TranslationResponse>>;
    batchGetTranslations(items: BatchTranslationRef[], options?: CallOptions): Promise<RequestResult<BatchTranslationResponse>>;
}
export declare const createMcsSdk: (config: McsSdkConfig) => McsSdk;
