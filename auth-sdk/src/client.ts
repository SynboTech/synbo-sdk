import {toAuthApiError} from './errors.js';
import {requestJSON, type HttpClientConfig} from './http.js';
import type {
  AuthAddress,
  AuthChallenge,
  AuthClientSource,
  AuthDevice,
  AuthHomepage,
  AuthMe,
  AuthProfile,
  AuthSession,
  DeviceUpsert,
  HomepagePatch,
  LinkAddressInput,
  ProfilePatch,
  VerifyWalletSignatureInput,
} from './types.js';

export type AuthSdkConfig = {
  /** Auth-server base URL (product001: https://auth.synbo.ai or http://127.0.0.1:18086). */
  baseUrl: string;
  timeoutMs?: number;
  retries?: number;
  /** Optional native/app attribution. Browser attribution is derived from Origin. */
  clientSource?: AuthClientSource;
};

/**
 * Auth REST client only. Does not store sessions, sign messages, or open UI.
 * Host apps own Keychain + wallet signing + AuthController orchestration.
 */
export class AuthSdk {
  private readonly http: HttpClientConfig;
  private readonly clientSource: AuthClientSource;

  constructor(config: AuthSdkConfig) {
    this.http = {
      baseUrl: config.baseUrl,
      timeoutMs: config.timeoutMs,
      retries: config.retries,
    };
    this.clientSource = {...config.clientSource};
  }

  getWalletChallenge(address: string): Promise<AuthChallenge> {
    return this.request<AuthChallenge>('/auth/wallet/challenge', {
      method: 'POST',
      body: {address},
    });
  }

  verifyWalletSignature(input: VerifyWalletSignatureInput): Promise<AuthSession> {
    return this.request<AuthSession>('/auth/wallet/verify', {
      method: 'POST',
      body: {...this.clientSource, ...input},
    });
  }

  refreshSession(refreshToken: string, source?: AuthClientSource): Promise<AuthSession> {
    return this.request<AuthSession>('/auth/refresh', {
      method: 'POST',
      body: {refreshToken, ...this.clientSource, ...source},
    });
  }

  logout(refreshToken: string, accessToken?: string): Promise<void>;
  logout(refreshToken: undefined, accessToken: string): Promise<void>;
  async logout(refreshToken: string | undefined, accessToken?: string): Promise<void> {
    await this.request('/auth/logout', {
      method: 'POST',
      body: {refreshToken},
      accessToken,
    });
  }

  getMe(accessToken: string): Promise<AuthMe> {
    return this.request<AuthMe>('/auth/me', {
      method: 'GET',
      accessToken,
    });
  }

  updateProfile(patch: ProfilePatch, accessToken: string): Promise<AuthProfile> {
    return this.request<AuthProfile>('/auth/profile', {
      method: 'PATCH',
      body: patch,
      accessToken,
    });
  }

  upsertDevice(input: DeviceUpsert, accessToken: string): Promise<AuthDevice> {
    return this.request<AuthDevice>('/auth/devices', {
      method: 'POST',
      body: input,
      accessToken,
    });
  }

  listAddresses(accessToken: string): Promise<{items: AuthAddress[]}> {
    return this.request<{items: AuthAddress[]}>('/auth/addresses', {
      method: 'GET',
      accessToken,
    });
  }

  getLinkChallenge(address: string, accessToken: string): Promise<AuthChallenge> {
    return this.request<AuthChallenge>('/auth/addresses/challenge', {
      method: 'POST',
      body: {address},
      accessToken,
    });
  }

  linkAddress(input: LinkAddressInput, accessToken: string): Promise<AuthAddress> {
    return this.request<AuthAddress>('/auth/addresses', {
      method: 'POST',
      body: input,
      accessToken,
    });
  }

  async unlinkAddress(address: string, accessToken: string): Promise<void> {
    await this.request(`/auth/addresses/${encodeURIComponent(address)}`, {
      method: 'DELETE',
      accessToken,
    });
  }

  setPrimaryAddress(address: string, accessToken: string): Promise<AuthAddress> {
    return this.request<AuthAddress>(
      `/auth/addresses/${encodeURIComponent(address)}/primary`,
      {
        method: 'PUT',
        accessToken,
      },
    );
  }

  getHomepage(accessToken: string): Promise<AuthHomepage> {
    return this.request<AuthHomepage>('/auth/homepage', {
      method: 'GET',
      accessToken,
    });
  }

  updateHomepage(patch: HomepagePatch, accessToken: string): Promise<AuthHomepage> {
    return this.request<AuthHomepage>('/auth/homepage', {
      method: 'PATCH',
      body: patch,
      accessToken,
    });
  }

  getPublicHomepage(userIdOrHandle: string): Promise<AuthHomepage> {
    const key = encodeURIComponent(userIdOrHandle);
    return this.request<AuthHomepage>(`/auth/users/${key}/homepage`, {
      method: 'GET',
    });
  }

  private async request<T>(
    path: string,
    options: {method: string; body?: unknown; accessToken?: string},
  ): Promise<T> {
    try {
      const headers: Record<string, string> = {};
      // Login and refresh already carry source metadata in JSON. Only
      // authenticated activity calls need these two attribution headers; raw
      // install identifiers are never repeated in proxy-visible headers.
      if (options.accessToken && this.clientSource.clientId) headers['X-Synbo-Client-Id'] = this.clientSource.clientId;
      if (options.accessToken && this.clientSource.platform) headers['X-Synbo-Platform'] = this.clientSource.platform;
      return await requestJSON<T>(this.http, path, {...options, headers});
    } catch (error) {
      throw toAuthApiError(error);
    }
  }
}

export function createAuthSdk(config: AuthSdkConfig): AuthSdk {
  return new AuthSdk(config);
}
