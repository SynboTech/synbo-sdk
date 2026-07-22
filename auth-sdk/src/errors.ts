import {HttpError} from './http.js';

export const AUTH_ERROR_CODES = [
  'AUTH_CHALLENGE_EXPIRED',
  'AUTH_SIGNATURE_INVALID',
  'AUTH_REFRESH_EXPIRED',
  'AUTH_ACCOUNT_MISMATCH',
  'AUTH_NETWORK_ERROR',
  'AUTH_SERVER_ERROR',
  'AUTH_BACKEND_NOT_CONFIGURED',
  'AUTH_ADDRESS_IN_USE',
  'AUTH_ADDRESS_NOT_LINKED',
  'AUTH_ADDRESS_CONSTRAINT',
  'AUTH_HOMEPAGE_NOT_FOUND',
  'AUTH_HOMEPAGE_PRIVATE',
  'AUTH_HOMEPAGE_HANDLE_TAKEN',
  'VALIDATION_ERROR',
  'NOT_FOUND',
] as const;

export type AuthErrorCode = (typeof AUTH_ERROR_CODES)[number];

const authErrorCodeSet = new Set<string>(AUTH_ERROR_CODES);

export class AuthApiError extends Error {
  constructor(
    readonly code: AuthErrorCode,
    message: string,
    readonly status?: number,
    readonly requestId?: string,
  ) {
    super(message);
    this.name = 'AuthApiError';
  }
}

export function isAuthErrorCode(value?: string): value is AuthErrorCode {
  return Boolean(value && authErrorCodeSet.has(value));
}

export function mapHttpStatusToAuthError(status: number): AuthErrorCode {
  if (status === 400 || status === 422) {
    return 'AUTH_SIGNATURE_INVALID';
  }
  if (status === 401) {
    return 'AUTH_REFRESH_EXPIRED';
  }
  if (status === 403) {
    return 'AUTH_ACCOUNT_MISMATCH';
  }
  if (status >= 500) {
    return 'AUTH_SERVER_ERROR';
  }
  return 'AUTH_SERVER_ERROR';
}

export function toAuthApiError(error: unknown): AuthApiError {
  if (error instanceof AuthApiError) {
    return error;
  }
  if (error instanceof HttpError) {
    const code = isAuthErrorCode(error.code)
      ? error.code
      : error.status
        ? mapHttpStatusToAuthError(error.status)
        : error.code === 'NETWORK_ERROR' ||
            error.code === 'REQUEST_TIMEOUT' ||
            error.code === 'REQUEST_ABORTED'
          ? 'AUTH_NETWORK_ERROR'
          : 'AUTH_SERVER_ERROR';
    return new AuthApiError(code, error.message, error.status, error.requestId);
  }
  return new AuthApiError(
    'AUTH_NETWORK_ERROR',
    error instanceof Error ? error.message : 'Auth network error',
  );
}
