export {WalletApiSdk, createWalletApiSdk} from './client';
export type {WalletApiSdkConfig} from './client';

export {WalletApiError, toWalletApiError} from './errors';
export {
  DEFAULT_PLATFORM_RUNTIME_CONFIG,
  mergePlatformRuntimeConfig,
} from './defaults';

export type {
  AppUpdateCheckInput,
  AppUpdateManifest,
  BrowserBanner,
  DappDirectoryFilters,
  DappEntry,
  DappPermission,
  PlatformRuntimeConfig,
  WalletConfig,
  WalletNetwork,
  WalletToken,
} from './types';
