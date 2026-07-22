import type {
  AppUpdateManifest,
  BrowserBanner,
  DappEntry,
  DappPermission,
  WalletConfig,
  WalletNetwork,
  WalletToken,
} from './types';

type BackendNetwork = {
  chainID: number;
  name: string;
  shortName?: string;
  symbol: string;
  rpcURL: string;
  fallbackRPCURLs?: string[];
  explorerURL?: string;
  enabled?: boolean;
  isCustom?: boolean;
};

type BackendToken = {
  chainID: number;
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  logoURL?: string;
  isNative?: boolean;
  enabled?: boolean;
  price?: string;
  priceStatus?: string;
};

type MarketDapp = {
  id: string;
  appName: string;
  developer?: string;
  category?: string;
  appURL: string;
  iconURL?: string;
  description?: string;
  chains?: string[];
};

type MarketBanner = {
  id: string;
  title?: string;
  imageURL: string;
  linkURL?: string;
  sortOrder?: number;
  updatedAt?: string;
};

type BackendPermission = {
  id?: string;
  dappId?: string;
  dappID?: string;
  origin: string;
  name?: string;
  iconUrl?: string;
  iconURL?: string;
  accounts?: string[];
  chains?: string[];
  methods?: string[];
  connectedAt?: string;
  lastUsedAt?: string;
  revokedAt?: string;
  metadata?: Record<string, unknown>;
};

type RemoteUpdateManifest = {
  hasUpdate?: boolean;
  platform?: 'android' | 'ios';
  latestVersion: string;
  latestBuild: number;
  minSupportedBuild?: number;
  forceUpdate?: boolean;
  apkUrl?: string;
  downloadUrl?: string;
  apkSize?: number | string;
  fileSize?: number | string;
  fileSizeBytes?: number | string;
  releaseNotes?: string[];
  sha256?: string;
};

export function mapWalletConfig(payload: {
  networks?: BackendNetwork[];
  tokens?: BackendToken[];
}): WalletConfig {
  return {
    networks: (payload.networks ?? [])
      .filter(item => item.enabled !== false)
      .map(mapNetwork),
    tokens: (payload.tokens ?? [])
      .filter(item => item.enabled !== false)
      .map(mapToken),
  };
}

function mapNetwork(item: BackendNetwork): WalletNetwork {
  return {
    chainId: item.chainID,
    name: item.name,
    shortName: item.shortName || item.symbol,
    rpcUrl: item.rpcURL,
    fallbackRpcUrls: item.fallbackRPCURLs ?? [],
    symbol: item.symbol,
    explorerUrl: item.explorerURL,
    isCustom: Boolean(item.isCustom),
  };
}

function mapToken(item: BackendToken): WalletToken {
  const price = numericPrice(item.price);
  return {
    chainId: item.chainID,
    address: item.address,
    symbol: item.symbol,
    name: item.name,
    decimals: item.decimals,
    logoUrl: item.logoURL,
    isNative: Boolean(item.isNative),
    price: price.toString(),
    priceStatus: item.priceStatus || (price > 0 ? 'available' : 'unavailable'),
  };
}

export function mapBanners(items: MarketBanner[], baseUrl: string): BrowserBanner[] {
  return items
    .filter(item => Boolean(item.imageURL))
    .map(item => ({
      id: item.id,
      title: item.title || item.id,
      imageUrl: absolutizeUrl(item.imageURL, baseUrl) ?? item.imageURL,
      url: item.linkURL
        ? absolutizeUrl(item.linkURL, baseUrl) ?? item.linkURL
        : undefined,
      sortOrder: item.sortOrder,
      updatedAt: item.updatedAt,
    }));
}

export function mapDapps(items: MarketDapp[], baseUrl: string): DappEntry[] {
  return items.map(item => ({
    id: item.id,
    name: item.appName,
    ecosystem: item.chains?.[0] || 'Multi-chain',
    category: item.category || 'general',
    description: item.description || item.developer || '',
    url: item.appURL,
    // Logos are served relative (/uploads/dapp-logos/...) by wallet-server.
    iconUrl: absolutizeUrl(item.iconURL, baseUrl),
    iconLabel: (item.appName || item.id).slice(0, 1).toUpperCase(),
  }));
}

export function mapPermission(item: BackendPermission): DappPermission {
  return {
    id: item.id,
    dappId: item.dappId ?? item.dappID,
    origin: item.origin,
    name: item.name,
    iconUrl: item.iconUrl ?? item.iconURL,
    accounts: item.accounts ?? [],
    chains: (item.chains ?? []).map(value => Number(value)).filter(Number.isFinite),
    methods: item.methods ?? [],
    connectedAt: parseTime(item.connectedAt) ?? Date.now(),
    lastUsedAt: parseTime(item.lastUsedAt),
    revokedAt: parseTime(item.revokedAt),
    metadata: item.metadata,
  };
}

export function mapUpdateManifest(
  body: RemoteUpdateManifest | {ok?: boolean; data?: RemoteUpdateManifest},
): AppUpdateManifest | undefined {
  const manifest =
    'data' in body && body.data ? body.data : (body as RemoteUpdateManifest);
  if (manifest.hasUpdate === false) {
    return undefined;
  }
  if (!manifest.latestVersion || !Number.isFinite(manifest.latestBuild)) {
    return undefined;
  }
  const apkSize = positiveNumber(
    manifest.apkSize ?? manifest.fileSizeBytes ?? manifest.fileSize,
  );
  return {
    hasUpdate: manifest.hasUpdate,
    platform: manifest.platform,
    latestVersion: manifest.latestVersion,
    latestBuild: manifest.latestBuild,
    minSupportedBuild: manifest.minSupportedBuild,
    forceUpdate: Boolean(manifest.forceUpdate),
    apkUrl: manifest.apkUrl,
    downloadUrl: manifest.downloadUrl ?? manifest.apkUrl,
    apkSize,
    releaseNotes: Array.isArray(manifest.releaseNotes) ? manifest.releaseNotes : [],
    sha256: manifest.sha256,
  };
}

function numericPrice(value?: string) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function parseTime(value?: string) {
  if (!value) {
    return undefined;
  }
  const time = Date.parse(value);
  return Number.isFinite(time) ? time : undefined;
}

function positiveNumber(value: unknown): number | undefined {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

function absolutizeUrl(url: string | undefined, baseUrl: string) {
  if (!url) {
    return undefined;
  }
  if (/^https?:\/\//i.test(url)) {
    return url;
  }
  return `${baseUrl.replace(/\/+$/, '')}/${url.replace(/^\/+/, '')}`;
}
