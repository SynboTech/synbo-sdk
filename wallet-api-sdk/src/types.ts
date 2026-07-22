/** Network row from GET /wallet/config (no runtime balances). */
export type WalletNetwork = {
  chainId: number;
  name: string;
  shortName: string;
  rpcUrl: string;
  fallbackRpcUrls: string[];
  symbol: string;
  explorerUrl?: string;
  isCustom: boolean;
};

/** Token metadata from GET /wallet/config (no live balances / fiat). */
export type WalletToken = {
  chainId: number;
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  logoUrl?: string;
  isNative: boolean;
  price: string;
  priceStatus: string;
};

export type WalletConfig = {
  networks: WalletNetwork[];
  tokens: WalletToken[];
};

export type PlatformRuntimeConfig = {
  maps: {
    provider: 'none' | 'google' | 'amap' | string;
    clientEnabled: boolean;
    poiSearchEnabled: boolean;
    reverseGeocodeEnabled: boolean;
    defaultCountry?: string;
    defaultCity?: string;
    publicClientConfig?: Record<string, string>;
  };
  stt: {
    enabled: boolean;
    provider: string;
    mode: 'sync' | 'async' | string;
    maxDurationSec: number;
    serverConfigured: boolean;
  };
  rtc: {
    enabled: boolean;
    provider: string;
    publicEndpoint?: string;
    audioOnlyDefault: boolean;
    maxVideoPublishers: number;
    tokenTTLSeconds: number;
    serverConfigured: boolean;
  };
  openim: {
    mode: string;
    realtimeTransport: string;
    sdkEnabled: boolean;
    tokenExposed: boolean;
    platformID: number;
  };
  features: Record<string, boolean>;
  warnings?: string[];
  updatedAt?: string;
};

export type DappDirectoryFilters = {
  clubId?: string;
  category?: string;
  chain?: string;
};

export type DappEntry = {
  id: string;
  name: string;
  ecosystem: string;
  category: string;
  description: string;
  url: string;
  iconUrl?: string;
  iconLabel: string;
};

export type BrowserBanner = {
  id: string;
  title: string;
  imageUrl: string;
  url?: string;
  sortOrder?: number;
  updatedAt?: string;
};

export type DappPermission = {
  id?: string;
  dappId?: string;
  origin: string;
  name?: string;
  iconUrl?: string;
  accounts: string[];
  chains: number[];
  methods: string[];
  connectedAt: number;
  lastUsedAt?: number;
  revokedAt?: number;
  metadata?: Record<string, unknown>;
};

export type AppUpdateCheckInput = {
  platform: 'android' | 'ios';
  versionName: string;
  versionCode: number;
  channel?: string;
  env?: string;
};

export type AppUpdateManifest = {
  hasUpdate?: boolean;
  platform?: 'android' | 'ios';
  latestVersion: string;
  latestBuild: number;
  minSupportedBuild?: number;
  forceUpdate?: boolean;
  apkUrl?: string;
  downloadUrl?: string;
  apkSize?: number;
  releaseNotes: string[];
  sha256?: string;
};
