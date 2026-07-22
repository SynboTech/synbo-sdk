import {afterEach, describe, expect, it, vi} from 'vitest';
import {createWalletApiSdk} from './client';

describe('WalletApiSdk', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('maps /wallet/config payload', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            networks: [
              {
                chainID: 1,
                name: 'Ethereum',
                symbol: 'ETH',
                rpcURL: 'https://rpc.example',
                enabled: true,
              },
            ],
            tokens: [
              {
                chainID: 1,
                address: '0x0',
                symbol: 'ETH',
                name: 'Ether',
                decimals: 18,
                isNative: true,
                price: '1',
              },
            ],
          }),
          {status: 200, headers: {'Content-Type': 'application/json'}},
        ),
      ),
    );

    const api = createWalletApiSdk({
      baseUrl: 'http://api.test',
      getAccessToken: async () => 'tok',
    });
    const config = await api.getWalletConfig();
    expect(config.networks[0]?.chainId).toBe(1);
    expect(config.tokens[0]?.symbol).toBe('ETH');
  });

  it('lists public dapps without Authorization', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          ok: true,
          data: [
            {
              id: 'd1',
              appName: 'Demo',
              appURL: 'https://demo.app',
              category: 'defi',
            },
          ],
        }),
        {status: 200, headers: {'Content-Type': 'application/json'}},
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const api = createWalletApiSdk({
      baseUrl: 'http://api.test',
      getAccessToken: async () => 'tok',
    });
    const dapps = await api.listDapps();
    expect(dapps[0]?.name).toBe('Demo');
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toBeUndefined();
  });

  it('unwraps {ok,data} envelope from wallet-server /wallet/config', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            ok: true,
            data: {
              networks: [
                {
                  chainID: 8453,
                  name: 'Base',
                  symbol: 'ETH',
                  rpcURL: 'https://base-rpc.example',
                  enabled: true,
                },
              ],
              tokens: [],
            },
          }),
          {status: 200, headers: {'Content-Type': 'application/json'}},
        ),
      ),
    );

    const api = createWalletApiSdk({
      baseUrl: 'http://api.test',
      getAccessToken: async () => 'tok',
    });
    const config = await api.getWalletConfig();
    expect(config.networks).toHaveLength(1);
    expect(config.networks[0]?.chainId).toBe(8453);
  });

  it('checks app updates', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            ok: true,
            data: {
              latestVersion: '1.2.0',
              latestBuild: 120,
              forceUpdate: false,
              downloadUrl: 'https://cdn.example/app.apk',
              releaseNotes: ['fix'],
            },
          }),
          {status: 200, headers: {'Content-Type': 'application/json'}},
        ),
      ),
    );

    const api = createWalletApiSdk({baseUrl: 'http://api.test'});
    const update = await api.checkAppUpdate({
      platform: 'android',
      versionName: '1.0.0',
      versionCode: 100,
    });
    expect(update?.latestBuild).toBe(120);
    expect(update?.downloadUrl).toBe('https://cdn.example/app.apk');
  });
});
