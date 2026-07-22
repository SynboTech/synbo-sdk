import {mergePlatformRuntimeConfig} from './defaults';
import {toWalletApiError} from './errors';
import {requestJSON, type HttpClientConfig} from './http';
import {
  mapBanners,
  mapDapps,
  mapPermission,
  mapUpdateManifest,
  mapWalletConfig,
} from './mappers';
import type {
  AppUpdateCheckInput,
  AppUpdateManifest,
  BrowserBanner,
  DappDirectoryFilters,
  DappEntry,
  DappPermission,
  PlatformRuntimeConfig,
  WalletConfig,
} from './types';

export type WalletApiSdkConfig = {
  /** API gateway / admin base URL. */
  baseUrl: string;
  /**
   * JWT from auth. Required for /wallet/config, /app/runtime-config,
   * /dapp-permissions. Directory endpoints are public (no token).
   */
  getAccessToken?: () => Promise<string | undefined>;
  onUnauthorized?: () => Promise<string | undefined>;
  timeoutMs?: number;
  retries?: number;
};

type Envelope<T> = {ok: boolean; message?: string; data?: T};

/**
 * Wallet **REST** client only.
 * Does NOT include Keyring, RPC balances, WalletConnect, or signing — those stay
 * in the App as wallet-runtime / WalletEngine (see FrontApp/sdk/sdk-boundaries.md).
 */
export class WalletApiSdk {
  private readonly http: HttpClientConfig;
  private readonly baseUrl: string;

  constructor(config: WalletApiSdkConfig) {
    this.baseUrl = config.baseUrl;
    this.http = {
      baseUrl: config.baseUrl,
      timeoutMs: config.timeoutMs,
      retries: config.retries,
      getAccessToken: config.getAccessToken,
      onUnauthorized: config.onUnauthorized,
    };
  }

  // --- Wallet config -------------------------------------------------------

  async getWalletConfig(): Promise<WalletConfig> {
    type ConfigPayload = {networks?: unknown[]; tokens?: unknown[]};
    // wallet-server wraps in {ok,data}; legacy club-service returned it bare.
    const payload = await this.request<ConfigPayload & {data?: ConfigPayload}>(
      '/wallet/config',
    );
    const config = payload.data ?? payload;
    return mapWalletConfig(config as Parameters<typeof mapWalletConfig>[0]);
  }

  // --- Platform runtime config ---------------------------------------------

  /**
   * NOTE: /app/runtime-config is served by club-service, not wallet-server.
   * Use a gateway/club baseUrl for this call (404 on a direct wallet port).
   */
  async getRuntimeConfig(): Promise<PlatformRuntimeConfig> {
    const payload = await this.request<Partial<PlatformRuntimeConfig>>(
      '/app/runtime-config',
    );
    return mergePlatformRuntimeConfig(payload);
  }

  // --- DApp directory (public) ---------------------------------------------

  async listBanners(): Promise<BrowserBanner[]> {
    const payload = await this.publicRequest<Envelope<unknown[]>>(
      '/market-api/banners?placement=browser_home',
    );
    if (!payload.ok) {
      throw new Error(payload.message || 'DApp banner request failed');
    }
    return mapBanners(
      (payload.data || []) as Parameters<typeof mapBanners>[0],
      this.baseUrl,
    );
  }

  async listDapps(filters?: DappDirectoryFilters): Promise<DappEntry[]> {
    return this.queryDapps('', filters);
  }

  async searchDapps(
    query: string,
    filters?: DappDirectoryFilters,
  ): Promise<DappEntry[]> {
    return this.queryDapps(query, filters);
  }

  // --- DApp permissions (auth) ---------------------------------------------

  async listPermissions(): Promise<DappPermission[]> {
    const items = await this.request<unknown[]>('/dapp-permissions');
    return items.map(item =>
      mapPermission(item as Parameters<typeof mapPermission>[0]),
    );
  }

  async savePermission(permission: DappPermission): Promise<DappPermission> {
    const item = await this.request<unknown>('/dapp-permissions', {
      method: 'POST',
      body: {
        origin: permission.origin,
        dappID: permission.dappId,
        name: permission.name,
        iconURL: permission.iconUrl,
        accounts: permission.accounts,
        chains: permission.chains.map(String),
        methods: permission.methods,
        metadata: permission.metadata,
      },
    });
    return mapPermission(item as Parameters<typeof mapPermission>[0]);
  }

  async revokePermission(origin: string): Promise<void> {
    await this.request(
      `/dapp-permissions?origin=${encodeURIComponent(origin)}`,
      {method: 'DELETE'},
    );
  }

  // --- App updates (public check) ------------------------------------------

  /**
   * NOTE: /app-updates/check is served by club-service, not wallet-server.
   * Use a gateway/club baseUrl for this call (404 on a direct wallet port).
   */
  async checkAppUpdate(
    input: AppUpdateCheckInput,
  ): Promise<AppUpdateManifest | undefined> {
    const params = new URLSearchParams({
      platform: input.platform,
      versionName: input.versionName,
      versionCode: String(input.versionCode),
    });
    if (input.channel) {
      params.set('channel', input.channel);
    }
    if (input.env) {
      params.set('env', input.env);
    }
    const body = await this.publicRequest<unknown>(
      `/app-updates/check?${params.toString()}`,
    );
    return mapUpdateManifest(body as Parameters<typeof mapUpdateManifest>[0]);
  }

  // --- Internals -----------------------------------------------------------

  private async queryDapps(
    query: string,
    filters?: DappDirectoryFilters,
  ): Promise<DappEntry[]> {
    const params = new URLSearchParams();
    if (query.trim()) {
      params.set('q', query.trim());
    }
    if (filters?.clubId?.trim()) {
      params.set('clubID', filters.clubId.trim());
    }
    if (filters?.category?.trim()) {
      params.set('category', filters.category.trim());
    }
    if (filters?.chain?.trim()) {
      params.set('chain', filters.chain.trim());
    }
    const suffix = params.toString() ? `?${params}` : '';
    const payload = await this.publicRequest<Envelope<unknown[]>>(
      `/market-api/dapps${suffix}`,
    );
    if (!payload.ok) {
      throw new Error(payload.message || 'dApp market request failed');
    }
    return mapDapps(
      (payload.data || []) as Parameters<typeof mapDapps>[0],
      this.baseUrl,
    );
  }

  private async request<T>(
    path: string,
    options?: {method?: string; body?: unknown},
  ): Promise<T> {
    try {
      return await requestJSON<T>(this.http, path, options);
    } catch (error) {
      throw toWalletApiError(error);
    }
  }

  /** Public endpoints: no Authorization header. */
  private async publicRequest<T>(path: string): Promise<T> {
    try {
      return await requestJSON<T>(
        {
          baseUrl: this.baseUrl,
          timeoutMs: this.http.timeoutMs,
          retries: this.http.retries,
        },
        path,
      );
    } catch (error) {
      throw toWalletApiError(error);
    }
  }
}

export function createWalletApiSdk(config: WalletApiSdkConfig): WalletApiSdk {
  return new WalletApiSdk(config);
}
