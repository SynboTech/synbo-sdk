import { requestJSON } from './http.js';
function encodeSeg(value) {
    return encodeURIComponent(value);
}
function optHeaders(options = {}) {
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
    config;
    constructor(config) {
        this.config = config;
    }
    createContent(body, options = {}) {
        if (!options.idempotencyKey)
            throw new Error('idempotencyKey is required for createContent');
        return requestJSON(this.config, '/contents', {
            method: 'POST',
            body,
            headers: optHeaders(options),
        });
    }
    getContent(contentType, externalContentId, options = {}) {
        return requestJSON(this.config, `/contents/${encodeSeg(contentType)}/${encodeSeg(externalContentId)}`, { headers: optHeaders(options) });
    }
    updateContent(contentType, externalContentId, body, options = {}) {
        if (!options.idempotencyKey)
            throw new Error('idempotencyKey is required for updateContent');
        if (!options.ifMatch)
            throw new Error('ifMatch is required for updateContent');
        return requestJSON(this.config, `/contents/${encodeSeg(contentType)}/${encodeSeg(externalContentId)}`, {
            method: 'PUT',
            body,
            headers: optHeaders(options),
        });
    }
    deleteContent(contentType, externalContentId, options = {}) {
        if (!options.idempotencyKey)
            throw new Error('idempotencyKey is required for deleteContent');
        if (!options.ifMatch)
            throw new Error('ifMatch is required for deleteContent');
        return requestJSON(this.config, `/contents/${encodeSeg(contentType)}/${encodeSeg(externalContentId)}`, {
            method: 'DELETE',
            headers: optHeaders(options),
        });
    }
    listTranslations(contentType, externalContentId, options = {}) {
        return requestJSON(this.config, `/contents/${encodeSeg(contentType)}/${encodeSeg(externalContentId)}/translations`, { headers: optHeaders(options) });
    }
    getTranslation(contentType, externalContentId, language, options = {}) {
        return requestJSON(this.config, `/contents/${encodeSeg(contentType)}/${encodeSeg(externalContentId)}/translations/${encodeSeg(language)}`, { headers: optHeaders(options) });
    }
    editTranslation(contentType, externalContentId, language, body, options = {}) {
        if (!options.actorId)
            throw new Error('actorId is required for editTranslation');
        if (!options.idempotencyKey)
            throw new Error('idempotencyKey is required for editTranslation');
        if (!options.ifMatch)
            throw new Error('ifMatch is required for editTranslation');
        return requestJSON(this.config, `/contents/${encodeSeg(contentType)}/${encodeSeg(externalContentId)}/translations/${encodeSeg(language)}`, { method: 'PUT', body, headers: optHeaders(options) });
    }
    requestTranslation(contentType, externalContentId, language, options = {}) {
        if (!options.idempotencyKey)
            throw new Error('idempotencyKey is required for requestTranslation');
        return requestJSON(this.config, `/contents/${encodeSeg(contentType)}/${encodeSeg(externalContentId)}/translations/${encodeSeg(language)}:request`, { method: 'POST', headers: optHeaders(options) });
    }
    undoTranslation(contentType, externalContentId, language, options = {}) {
        if (!options.actorId)
            throw new Error('actorId is required for undoTranslation');
        if (!options.idempotencyKey)
            throw new Error('idempotencyKey is required for undoTranslation');
        if (!options.ifMatch)
            throw new Error('ifMatch is required for undoTranslation');
        return requestJSON(this.config, `/contents/${encodeSeg(contentType)}/${encodeSeg(externalContentId)}/translations/${encodeSeg(language)}:undo`, { method: 'POST', headers: optHeaders(options) });
    }
    batchGetTranslations(items, options = {}) {
        return requestJSON(this.config, '/translations:batchGet', {
            method: 'POST',
            body: { items },
            headers: optHeaders(options),
            allowNotModified: true,
        });
    }
}
export const createMcsSdk = (config) => new McsSdk(config);
