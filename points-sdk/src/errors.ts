import {HttpError} from './http.js';

export const POINTS_ERROR_CODES = [
  'UNAUTHORIZED',
  'VALIDATION_ERROR',
  'INTERNAL_ERROR',
  'POINTS_NETWORK_ERROR',
  'POINTS_SERVER_ERROR',
] as const;

export type PointsErrorCode = (typeof POINTS_ERROR_CODES)[number];

export class PointsApiError extends Error {
  constructor(readonly code: PointsErrorCode | string, message: string, readonly status?: number) {
    super(message);
    this.name = 'PointsApiError';
  }
}

export function toPointsApiError(error: unknown): PointsApiError {
  if (error instanceof PointsApiError) return error;
  if (error instanceof HttpError) {
    if (error.code === 'NETWORK_ERROR' || error.code === 'REQUEST_TIMEOUT') {
      return new PointsApiError('POINTS_NETWORK_ERROR', error.message, error.status);
    }
    if (error.status && error.status >= 500) return new PointsApiError('POINTS_SERVER_ERROR', error.message, error.status);
    return new PointsApiError(error.code, error.message, error.status);
  }
  return new PointsApiError('POINTS_NETWORK_ERROR', error instanceof Error ? error.message : 'Points request failed');
}
