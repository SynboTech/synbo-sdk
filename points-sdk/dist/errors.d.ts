export declare const POINTS_ERROR_CODES: readonly ["UNAUTHORIZED", "VALIDATION_ERROR", "INTERNAL_ERROR", "POINTS_NETWORK_ERROR", "POINTS_SERVER_ERROR"];
export type PointsErrorCode = (typeof POINTS_ERROR_CODES)[number];
export declare class PointsApiError extends Error {
    readonly code: PointsErrorCode | string;
    readonly status?: number | undefined;
    constructor(code: PointsErrorCode | string, message: string, status?: number | undefined);
}
export declare function toPointsApiError(error: unknown): PointsApiError;
