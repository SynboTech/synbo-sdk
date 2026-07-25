import {requestJSON, type HttpClientConfig, type RequestResult} from './http.js';
import type {
  BatchTranslationRef,
  BatchTranslationResponse,
  CallOptions,
  ContentResponse,
  CreateContentRequest,
  EditTranslationRequest,
  TranslationListResponse,
  TranslationResponse,
  UpdateContentRequest,
} from './types.js';

export type McsSdkConfig = HttpClientConfig;

function encodeSeg(value: string): string {
  return encodeURIComponent(value);
}

function optHeaders(options: CallOptions = {}): Record<string, string | undefined> {
  return {
    'Idempotency-Key': options.idempotencyKey,
    'If-Match': options.ifMatch,
    'X-Actor-ID': options.actorId,
    'X-Request-ID': options.requestId,
    'If-None-Match': options.ifNoneMatch,
  };
}

/** Public integration client for Multilingual Content Service (`api/openapi.yaml`). Admin APIs excluded. */
export class McsSdk {
  constructor(private readonly config: McsSdkConfig) {}

  createContent(body: CreateContentRequest, options: CallOptions = {}): Promise<RequestResult<ContentResponse>> {
    if (!options.idempotencyKey) throw new Error('idempotencyKey is required for createContent');
    return requestJSON(this.config, '/contents', {
      method: 'POST',
      body,
      headers: optHeaders(options),
    });
  }

  getContent(contentType: string, externalContentId: string, options: CallOptions = {}): Promise<RequestResult<ContentResponse>> {
    return requestJSON(
      this.config,
      `/contents/${encodeSeg(contentType)}/${encodeSeg(externalContentId)}`,
      {headers: optHeaders(options)},
    );
  }

  updateContent(
    contentType: string,
    externalContentId: string,
    body: UpdateContentRequest,
    options: CallOptions = {},
  ): Promise<RequestResult<ContentResponse>> {
    if (!options.idempotencyKey) throw new Error('idempotencyKey is required for updateContent');
    if (!options.ifMatch) throw new Error('ifMatch is required for updateContent');
    return requestJSON(this.config, `/contents/${encodeSeg(contentType)}/${encodeSeg(externalContentId)}`, {
      method: 'PUT',
      body,
      headers: optHeaders(options),
    });
  }

  deleteContent(contentType: string, externalContentId: string, options: CallOptions = {}): Promise<RequestResult<void>> {
    if (!options.idempotencyKey) throw new Error('idempotencyKey is required for deleteContent');
    if (!options.ifMatch) throw new Error('ifMatch is required for deleteContent');
    return requestJSON(this.config, `/contents/${encodeSeg(contentType)}/${encodeSeg(externalContentId)}`, {
      method: 'DELETE',
      headers: optHeaders(options),
    });
  }

  listTranslations(
    contentType: string,
    externalContentId: string,
    options: CallOptions = {},
  ): Promise<RequestResult<TranslationListResponse>> {
    return requestJSON(
      this.config,
      `/contents/${encodeSeg(contentType)}/${encodeSeg(externalContentId)}/translations`,
      {headers: optHeaders(options)},
    );
  }

  getTranslation(
    contentType: string,
    externalContentId: string,
    language: string,
    options: CallOptions = {},
  ): Promise<RequestResult<TranslationResponse>> {
    return requestJSON(
      this.config,
      `/contents/${encodeSeg(contentType)}/${encodeSeg(externalContentId)}/translations/${encodeSeg(language)}`,
      {headers: optHeaders(options)},
    );
  }

  editTranslation(
    contentType: string,
    externalContentId: string,
    language: string,
    body: EditTranslationRequest,
    options: CallOptions = {},
  ): Promise<RequestResult<TranslationResponse>> {
    if (!options.actorId) throw new Error('actorId is required for editTranslation');
    if (!options.idempotencyKey) throw new Error('idempotencyKey is required for editTranslation');
    if (!options.ifMatch) throw new Error('ifMatch is required for editTranslation');
    return requestJSON(
      this.config,
      `/contents/${encodeSeg(contentType)}/${encodeSeg(externalContentId)}/translations/${encodeSeg(language)}`,
      {method: 'PUT', body, headers: optHeaders(options)},
    );
  }

  requestTranslation(
    contentType: string,
    externalContentId: string,
    language: string,
    options: CallOptions = {},
  ): Promise<RequestResult<TranslationResponse>> {
    if (!options.idempotencyKey) throw new Error('idempotencyKey is required for requestTranslation');
    return requestJSON(
      this.config,
      `/contents/${encodeSeg(contentType)}/${encodeSeg(externalContentId)}/translations/${encodeSeg(language)}:request`,
      {method: 'POST', headers: optHeaders(options)},
    );
  }

  undoTranslation(
    contentType: string,
    externalContentId: string,
    language: string,
    options: CallOptions = {},
  ): Promise<RequestResult<TranslationResponse>> {
    if (!options.actorId) throw new Error('actorId is required for undoTranslation');
    if (!options.idempotencyKey) throw new Error('idempotencyKey is required for undoTranslation');
    if (!options.ifMatch) throw new Error('ifMatch is required for undoTranslation');
    return requestJSON(
      this.config,
      `/contents/${encodeSeg(contentType)}/${encodeSeg(externalContentId)}/translations/${encodeSeg(language)}:undo`,
      {method: 'POST', headers: optHeaders(options)},
    );
  }

  batchGetTranslations(
    items: BatchTranslationRef[],
    options: CallOptions = {},
  ): Promise<RequestResult<BatchTranslationResponse>> {
    return requestJSON(this.config, '/translations:batchGet', {
      method: 'POST',
      body: {items},
      headers: optHeaders(options),
      allowNotModified: true,
    });
  }
}

export const createMcsSdk = (config: McsSdkConfig) => new McsSdk(config);
