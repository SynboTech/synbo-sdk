import {describe, expect, it} from 'vitest';
import {BlogApiError, toBlogApiError} from './errors';
import {HttpError} from './http';

describe('toBlogApiError', () => {
  it('passes through backend contract codes', () => {
    const error = toBlogApiError(
      new HttpError('VBLOG_POST_DAILY_LIMIT', 'daily post limit exceeded', 429, undefined, 'req-1'),
    );
    expect(error).toBeInstanceOf(BlogApiError);
    expect(error.code).toBe('VBLOG_POST_DAILY_LIMIT');
    expect(error.status).toBe(429);
    expect(error.requestId).toBe('req-1');
  });

  it('maps transport failures to BLOG_NETWORK_ERROR', () => {
    expect(toBlogApiError(new HttpError('NETWORK_ERROR', 'offline')).code).toBe(
      'BLOG_NETWORK_ERROR',
    );
    expect(toBlogApiError(new HttpError('REQUEST_TIMEOUT', 'timeout')).code).toBe(
      'BLOG_NETWORK_ERROR',
    );
    expect(toBlogApiError(new HttpError('REQUEST_ABORTED', 'aborted')).code).toBe(
      'BLOG_NETWORK_ERROR',
    );
  });

  it('folds unknown http codes into BLOG_UNKNOWN_ERROR', () => {
    const error = toBlogApiError(new HttpError('HTTP_502', 'bad gateway', 502));
    expect(error.code).toBe('BLOG_UNKNOWN_ERROR');
    expect(error.status).toBe(502);
  });

  it('wraps non-http errors', () => {
    const error = toBlogApiError(new Error('boom'));
    expect(error.code).toBe('BLOG_UNKNOWN_ERROR');
    expect(error.message).toBe('boom');
  });

  it('is idempotent for BlogApiError inputs', () => {
    const original = new BlogApiError('VBLOG_FORBIDDEN', 'forbidden', 403);
    expect(toBlogApiError(original)).toBe(original);
  });
});
