import {afterEach, describe, expect, it, vi} from 'vitest';
import {createAuthSdk} from './client.js';
import {AuthApiError} from './errors.js';

describe('AuthSdk', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('posts wallet challenge', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          address: '0xabc',
          nonce: 'n1',
          message: 'sign me',
          expiresAt: '2099-01-01T00:00:00Z',
        }),
        {status: 200, headers: {'Content-Type': 'application/json'}},
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const auth = createAuthSdk({baseUrl: 'http://auth.test'});
    const challenge = await auth.getWalletChallenge('0xABC');
    expect(challenge.nonce).toBe('n1');
    expect(fetchMock).toHaveBeenCalledWith(
      'http://auth.test/auth/wallet/challenge',
      expect.objectContaining({method: 'POST'}),
    );
  });

  it('maps invalid signature responses to AuthApiError', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({code: 'AUTH_SIGNATURE_INVALID', message: 'bad sig'}),
          {status: 400, headers: {'Content-Type': 'application/json'}},
        ),
      ),
    );

    const auth = createAuthSdk({baseUrl: 'http://auth.test'});
    await expect(
      auth.verifyWalletSignature({
        address: '0x1',
        message: 'm',
        nonce: 'n',
        signature: '0xsig',
      }),
    ).rejects.toMatchObject({
      name: 'AuthApiError',
      code: 'AUTH_SIGNATURE_INVALID',
      status: 400,
    } satisfies Partial<AuthApiError>);
  });

  it('sends bearer token for getMe', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({user: {id: 'u1', address: '0x1'}}),
        {status: 200, headers: {'Content-Type': 'application/json'}},
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const auth = createAuthSdk({baseUrl: 'http://auth.test'});
    await auth.getMe('access-tok');
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(init.headers).toMatchObject({Authorization: 'Bearer access-tok'});
  });

  it('adds configured client source without changing the existing login call shape', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          user: {id: 'user_1', address: '0x1'},
          address: '0x1',
          accessToken: 'access',
          refreshToken: 'refresh',
          accessTokenExpiresAt: '2099-01-01T00:00:00Z',
          refreshTokenExpiresAt: '2099-02-01T00:00:00Z',
        }),
        {status: 200, headers: {'Content-Type': 'application/json'}},
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const auth = createAuthSdk({
      baseUrl: 'http://auth.test',
      clientSource: {clientId: 'synbo-wallet', platform: 'ios', rootDomain: 'synbo.ai', deviceId: 'install-1', deviceModel: 'iPhone', appVersion: '2.0.0'},
    });
    await auth.verifyWalletSignature({address: '0x1', message: 'm', nonce: 'n', signature: '0xsig'});
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(JSON.parse(String(init.body))).toMatchObject({
      clientId: 'synbo-wallet',
      platform: 'ios',
      rootDomain: 'synbo.ai',
      deviceId: 'install-1',
      deviceModel: 'iPhone',
      appVersion: '2.0.0',
    });
    expect(init.headers).not.toHaveProperty('X-Synbo-Client-Id');
    expect(init.headers).not.toHaveProperty('X-Synbo-Platform');
    expect(init.headers).not.toHaveProperty('X-Synbo-Device-Id');
    expect(init.headers).not.toHaveProperty('X-Synbo-Device-Model');
    expect(init.headers).not.toHaveProperty('X-Synbo-App-Version');
    await auth.getMe('access');
    const authenticatedInit = fetchMock.mock.calls[1]?.[1] as RequestInit;
    expect(authenticatedInit.headers).toMatchObject({
      Authorization: 'Bearer access',
      'X-Synbo-Client-Id': 'synbo-wallet',
      'X-Synbo-Platform': 'ios',
    });
    expect(authenticatedInit.headers).not.toHaveProperty('X-Synbo-Device-Id');
  });

  it('rotates refresh with optional source and supports profile/device APIs', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (String(url).endsWith('/auth/profile')) {
        return new Response(JSON.stringify({userId: 'user_1', displayName: 'Alice', avatarLabel: 'A'}), {status: 200});
      }
      if (String(url).endsWith('/auth/devices')) {
        return new Response(JSON.stringify({id: 'd1', userId: 'user_1', deviceId: 'phone', platform: 'ios', lastSeenAt: 'now', createdAt: 'now', updatedAt: 'now'}), {status: 200});
      }
      return new Response(JSON.stringify({user: {id: 'user_1', address: '0x1'}, address: '0x1', accessToken: 'a', refreshToken: 'r2', accessTokenExpiresAt: 'later', refreshTokenExpiresAt: 'later'}), {status: 200});
    });
    vi.stubGlobal('fetch', fetchMock);
    const auth = createAuthSdk({baseUrl: 'http://auth.test'});
    await auth.refreshSession('r1', {platform: 'android'});
    await auth.updateProfile({displayName: 'Alice'}, 'access');
    await auth.upsertDevice({deviceId: 'phone', platform: 'ios'}, 'access');
    expect(JSON.parse(String((fetchMock.mock.calls[0]?.[1] as RequestInit).body))).toMatchObject({refreshToken: 'r1', platform: 'android'});
    expect(String(fetchMock.mock.calls[1]?.[0])).toContain('/auth/profile');
    expect(String(fetchMock.mock.calls[2]?.[0])).toContain('/auth/devices');
  });

  it('supports refresh-token-only logout', async () => {
    const fetchMock = vi.fn(async () => new Response(null, {status: 204}));
    vi.stubGlobal('fetch', fetchMock);
    const auth = createAuthSdk({baseUrl: 'http://auth.test'});
    await auth.logout('refresh-token');
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(JSON.parse(String(init.body))).toEqual({refreshToken: 'refresh-token'});
    expect(init.headers).not.toHaveProperty('Authorization');
  });

  it('lists addresses and fetches public homepage', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (String(url).includes('/auth/addresses')) {
        return new Response(JSON.stringify({items: [{id: 'a1', userId: 'u1', address: '0x1', isPrimary: true}]}), {
          status: 200,
          headers: {'Content-Type': 'application/json'},
        });
      }
      return new Response(
        JSON.stringify({userId: 'u1', displayName: 'Alice', visibility: 'public', showAddress: false}),
        {status: 200, headers: {'Content-Type': 'application/json'}},
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const auth = createAuthSdk({baseUrl: 'http://auth.test'});
    const addresses = await auth.listAddresses('tok');
    expect(addresses.items[0]?.address).toBe('0x1');
    const home = await auth.getPublicHomepage('alice');
    expect(home.displayName).toBe('Alice');
    expect(String(fetchMock.mock.calls[1]?.[0])).toContain('/auth/users/alice/homepage');
  });
});
