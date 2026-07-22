import {afterEach, describe, expect, it, vi} from 'vitest';
import {createPointsSdk} from './client.js';

describe('PointsSdk', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('loads current account with the shared auth token', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({userId:'user_1',balance:12,lifetimeEarned:15,lifetimeSpent:3,updatedAt:'2026-07-21T00:00:00Z'}), {status:200}));
    vi.stubGlobal('fetch', fetchMock);
    const points = createPointsSdk({baseUrl:'https://points.synbo.ai', getAccessToken:async () => 'shared-jwt'});
    await expect(points.getMyAccount()).resolves.toMatchObject({balance:12});
    expect(fetchMock).toHaveBeenCalledWith('https://points.synbo.ai/points-api/v1/me', expect.objectContaining({headers:expect.objectContaining({Authorization:'Bearer shared-jwt'})}));
  });

  it('builds bounded ledger pagination and maps nested API errors', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (String(url).includes('ledger')) return new Response(JSON.stringify({items:[],nextCursor:'next'}), {status:200});
      return new Response(JSON.stringify({error:{code:'UNAUTHORIZED',message:'invalid access token'}}), {status:401});
    });
    vi.stubGlobal('fetch', fetchMock);
    const points = createPointsSdk({baseUrl:'https://points.synbo.ai'});
    await points.getMyLedger({cursor:'cursor',limit:999}, 'jwt');
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('cursor=cursor&limit=100');
    await expect(points.getMyAccount('bad')).rejects.toMatchObject({name:'PointsApiError',code:'UNAUTHORIZED',status:401});
  });

  it('refreshes once through onUnauthorized', async () => {
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      const authorization = (init?.headers as Record<string,string>)?.Authorization;
      if (authorization === 'Bearer old') return new Response(JSON.stringify({error:{code:'UNAUTHORIZED',message:'expired'}}), {status:401});
      return new Response(JSON.stringify({userId:'user_1',balance:0,lifetimeEarned:0,lifetimeSpent:0,updatedAt:'2026-07-21T00:00:00Z'}), {status:200});
    });
    vi.stubGlobal('fetch', fetchMock);
    const points = createPointsSdk({baseUrl:'https://points.synbo.ai',getAccessToken:async ()=>'old',onUnauthorized:async ()=>'new'});
    await expect(points.getMyAccount()).resolves.toMatchObject({userId:'user_1'});
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
