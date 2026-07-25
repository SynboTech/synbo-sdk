import {describe, expect, it, vi} from 'vitest';
import {createNewsSdk} from './client.js';
import {NewsApiError} from './http.js';

describe('NewsSdk', () => {
  it('lists published contents with platform attribution', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({items: [], nextCursor: undefined}), {
        status: 200,
        headers: {'Content-Type': 'application/json'},
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const sdk = createNewsSdk({
      baseUrl: 'https://news.example.com',
      platform: 'synbo-wallet',
      getServiceToken: () => 'tok',
    });
    await sdk.listPublishedContents({locale: 'zh-CN', limit: 10});

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toContain('https://news.example.com/api/v1/contents?');
    expect(String(url)).toContain('platform=synbo-wallet');
    expect(String(url)).toContain('locale=zh-CN');
    expect((init as RequestInit).headers).toMatchObject({
      'X-Synbo-Platform': 'synbo-wallet',
      Authorization: 'Bearer tok',
    });
  });

  it('parses flat NEWS error envelope', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            code: 'platform_forbidden',
            message: 'platform not allowed',
            requestId: 'news-req-1',
          }),
          {status: 403, headers: {'Content-Type': 'application/json'}},
        ),
      ),
    );

    const sdk = createNewsSdk({baseUrl: 'https://news.example.com', platform: 'x', retries: 0});
    await expect(sdk.getPublishedFeed('home')).rejects.toMatchObject({
      name: 'NewsApiError',
      code: 'platform_forbidden',
      message: 'platform not allowed',
      status: 403,
      requestId: 'news-req-1',
    } satisfies Partial<NewsApiError>);
  });
});
