import {afterEach, describe, expect, it, vi} from 'vitest';
import {createBlogSdk} from './client';
import {BlogApiError} from './errors';

describe('BlogSdk', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('unwraps envelope data on success', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            ok: true,
            data: {
              items: [{id: 'p1', content: 'hi'}],
            },
          }),
          {status: 200, headers: {'Content-Type': 'application/json'}},
        ),
      ),
    );

    const blog = createBlogSdk({baseUrl: 'http://blog.test'});
    const page = await blog.feedLatest({limit: 10});
    expect(page.items[0]?.id).toBe('p1');
    expect(fetch).toHaveBeenCalledWith(
      'http://blog.test/blog-api/v1/feeds/latest?limit=10',
      expect.objectContaining({method: 'GET'}),
    );
  });

  it('attaches bearer token from getAccessToken', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ok: true, data: {id: 'p1'}}), {
        status: 200,
        headers: {'Content-Type': 'application/json'},
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const blog = createBlogSdk({
      baseUrl: 'http://blog.test',
      getAccessToken: async () => 'tok-123',
    });
    await blog.getPost('p1');

    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(init.headers).toMatchObject({
      Authorization: 'Bearer tok-123',
    });
  });

  it('maps backend error codes to BlogApiError', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            code: 'VBLOG_POST_NOT_FOUND',
            message: 'missing',
            requestId: 'r1',
          }),
          {status: 404, headers: {'Content-Type': 'application/json'}},
        ),
      ),
    );

    const blog = createBlogSdk({baseUrl: 'http://blog.test'});
    await expect(blog.getPost('missing')).rejects.toMatchObject({
      name: 'BlogApiError',
      code: 'VBLOG_POST_NOT_FOUND',
      status: 404,
      requestId: 'r1',
    } satisfies Partial<BlogApiError>);
  });
});
