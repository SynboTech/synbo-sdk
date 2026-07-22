import { HttpError } from './http.js';
export const POINTS_ERROR_CODES = [
    'UNAUTHORIZED',
    'VALIDATION_ERROR',
    'INTERNAL_ERROR',
    'POINTS_NETWORK_ERROR',
    'POINTS_SERVER_ERROR',
];
export class PointsApiError extends Error {
    constructor(code, message, status) {
        super(message);
        this.code = code;
        this.status = status;
        this.name = 'PointsApiError';
    }
}
export function toPointsApiError(error) {
    if (error instanceof PointsApiError)
        return error;
    if (error instanceof HttpError) {
        if (error.code === 'NETWORK_ERROR' || error.code === 'REQUEST_TIMEOUT') {
            return new PointsApiError('POINTS_NETWORK_ERROR', error.message, error.status);
        }
        if (error.status && error.status >= 500)
            return new PointsApiError('POINTS_SERVER_ERROR', error.message, error.status);
        return new PointsApiError(error.code, error.message, error.status);
    }
    return new PointsApiError('POINTS_NETWORK_ERROR', error instanceof Error ? error.message : 'Points request failed');
}
