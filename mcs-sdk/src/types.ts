import type {components} from './generated/openapi.js';

export type Schemas = components['schemas'];
export type CreateContentRequest = Schemas['CreateContentRequest'];
export type UpdateContentRequest = Schemas['UpdateContentRequest'];
export type EditTranslationRequest = Schemas['EditTranslationRequest'];
export type Content = Schemas['Content'];
export type ContentResponse = Schemas['ContentResponse'];
export type Translation = Schemas['Translation'];
export type TranslationResponse = Schemas['TranslationResponse'];
export type TranslationListResponse = Schemas['TranslationListResponse'];
export type BatchTranslationRef = Schemas['BatchTranslationRef'];
export type BatchTranslationRequest = Schemas['BatchTranslationRequest'];
export type BatchTranslationResponse = Schemas['BatchTranslationResponse'];
export type BatchTranslationItem = Schemas['BatchTranslationItem'];

export type CallOptions = {
  idempotencyKey?: string;
  ifMatch?: string;
  actorId?: string;
  requestId?: string;
  ifNoneMatch?: string;
};
