import {isBlogApiErrorCode, type BlogApiErrorCode} from './contract';
import {HttpError} from './http';

export class BlogApiError extends Error {
  constructor(
    readonly code: BlogApiErrorCode | 'BLOG_NETWORK_ERROR' | 'BLOG_UNKNOWN_ERROR',
    message: string,
    readonly status?: number,
    readonly requestId?: string,
  ) {
    super(message);
    this.name = 'BlogApiError';
  }
}

/**
 * Converts a transport-level failure into a BlogApiError. Backend contract
 * codes (VBLOG_*, VALIDATION_ERROR, ...) pass through; anything else folds
 * into BLOG_NETWORK_ERROR / BLOG_UNKNOWN_ERROR.
 */
export function toBlogApiError(error: unknown): BlogApiError {
  if (error instanceof BlogApiError) {
    return error;
  }
  if (error instanceof HttpError) {
    if (isBlogApiErrorCode(error.code)) {
      return new BlogApiError(error.code, error.message, error.status, error.requestId);
    }
    if (
      error.code === 'NETWORK_ERROR' ||
      error.code === 'REQUEST_TIMEOUT' ||
      error.code === 'REQUEST_ABORTED'
    ) {
      return new BlogApiError('BLOG_NETWORK_ERROR', error.message, error.status, error.requestId);
    }
    return new BlogApiError('BLOG_UNKNOWN_ERROR', error.message, error.status, error.requestId);
  }
  return new BlogApiError(
    'BLOG_UNKNOWN_ERROR',
    error instanceof Error ? error.message : 'Blog request failed',
  );
}
