import {describe, expect, it, vi} from 'vitest';
import {createMcsSdk} from './client.js';
import {McsApiError} from './http.js';

describe('McsSdk', () => {
  it('sends X-API-Key and creates content', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({data: {id: '1'}, meta: {request_id: 'r1'}}), {
        status: 202,
        headers: {'Content-Type': 'application/json', ETag: '"v1"'},
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const sdk = createMcsSdk({baseUrl: 'https://translation.example.com/v1', apiKey: 'key-1'});
    const result = await sdk.createContent(
      {
        content_type: 'article',
        external_content_id: 'news-1',
        owner_id: 'editor-1',
        source_text: 'hello',
      },
      {idempotencyKey: 'idem-0123456789abcd'},
    );

    expect(result.status).toBe(202);
    expect(result.etag).toBe('"v1"');
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe('https://translation.example.com/v1/contents');
    expect((init as RequestInit).headers).toMatchObject({
      'X-API-Key': 'key-1',
      'Idempotency-Key': 'idem-0123456789abcd',
    });
  });

  it('parses flat MCS error envelope', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            code: 'etag_mismatch',
            message: 'If-Match does not match',
            request_id: 'req-9',
            retryable: false,
          }),
          {status: 409, headers: {'Content-Type': 'application/json'}},
        ),
      ),
    );

    const sdk = createMcsSdk({baseUrl: 'https://translation.example.com/v1', apiKey: 'key-1', retries: 0});
    await expect(sdk.getContent('article', 'x')).rejects.toMatchObject({
      name: 'McsApiError',
      code: 'etag_mismatch',
      message: 'If-Match does not match',
      status: 409,
      requestId: 'req-9',
      retryable: false,
    } satisfies Partial<McsApiError>);
  });
});
