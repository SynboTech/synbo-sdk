/** Subset of Backend Web/contracts/blog.openapi.json error codes used by clients. */
export const BLOG_API_ERROR_CODES = [
  'VALIDATION_ERROR',
  'METHOD_NOT_ALLOWED',
  'UNAUTHORIZED',
  'FORBIDDEN',
  'NOT_FOUND',
  'OPS_NOT_CONFIGURED',
  'SERVER_ERROR',
  'VBLOG_POST_DAILY_LIMIT',
  'VBLOG_CLUB_PERMISSION_DENIED',
  'VBLOG_TAG_NOT_FOUND',
  'VBLOG_TAG_DISABLED',
  'VBLOG_CONTENT_INVALID',
  'VBLOG_LANG_MISMATCH',
  'VBLOG_FORBIDDEN',
  'VBLOG_POST_NOT_FOUND',
  'VBLOG_COMMENT_NOT_FOUND',
  'VBLOG_CANNOT_FOLLOW_SELF',
  'VBLOG_ACTOR_BANNED',
  'RATE_LIMITED',
  'MEDIA_NOT_CONFIGURED',
] as const;

export type BlogApiErrorCode = (typeof BLOG_API_ERROR_CODES)[number];

const blogApiErrorCodeSet = new Set<string>(BLOG_API_ERROR_CODES);

export function isBlogApiErrorCode(value: string): value is BlogApiErrorCode {
  return blogApiErrorCodeSet.has(value);
}
