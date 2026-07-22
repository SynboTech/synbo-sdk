import {HttpError} from './http';

export class WalletApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status?: number,
    readonly requestId?: string,
  ) {
    super(message);
    this.name = 'WalletApiError';
  }
}

export function toWalletApiError(error: unknown): WalletApiError {
  if (error instanceof WalletApiError) {
    return error;
  }
  if (error instanceof HttpError) {
    if (
      error.code === 'NETWORK_ERROR' ||
      error.code === 'REQUEST_TIMEOUT' ||
      error.code === 'REQUEST_ABORTED'
    ) {
      return new WalletApiError(
        'WALLET_API_NETWORK_ERROR',
        error.message,
        error.status,
        error.requestId,
      );
    }
    return new WalletApiError(error.code, error.message, error.status, error.requestId);
  }
  return new WalletApiError(
    'WALLET_API_UNKNOWN_ERROR',
    error instanceof Error ? error.message : 'Wallet API request failed',
  );
}
