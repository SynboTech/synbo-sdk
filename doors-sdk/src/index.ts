// @synbo/doors-sdk — generated types + a small typed client for the SynboDoor API.
//
// The type surface (types.gen.ts) is generated from SynboDoors/contracts/doors.openapi.json
// (OpenAPI 3.1) via SynboDoors `npm run contract:gen-ts`. Do not edit types.gen.ts by hand.

import type { components, paths, operations } from "./types.gen";

export type { components, paths, operations };

/** All named schemas from the contract, e.g. Schemas["Project"]. */
export type Schemas = components["schemas"];

// Curated aliases for the entities the frontends consume most often.
export type Project = Schemas["Project"];
export type HotItem = Schemas["HotItem"];
export type HotResponse = Schemas["HotResponse"];
export type Person = Schemas["Person"];
export type Investor = Schemas["Investor"];
export type Round = Schemas["Round"];
export type FundraisingStats = Schemas["FundraisingStats"];
export type FundraisingStatPoint = Schemas["FundraisingStatPoint"];
export type DashboardStats = Schemas["DashboardStats"];
export type MarketStats = Schemas["MarketStats"];
export type MarketMetricSeries = Schemas["MarketMetricSeries"];
export type MarketMetricPoint = Schemas["MarketMetricPoint"];
export type MarketMetricUpsert = Schemas["MarketMetricUpsert"];
export type Ecosystem = Schemas["Ecosystem"];
export type Tag = Schemas["Tag"];
export type NewsItem = Schemas["NewsItem"];
export type ArchiveItem = Schemas["ArchiveItem"];
export type DealItem = Schemas["DealItem"];
export type Token = Schemas["Token"];
export type Tokenomics = Schemas["Tokenomics"];
export type SearchItem = Schemas["SearchItem"];
export type SearchResponse = Schemas["SearchResponse"];
export type Quota = Schemas["Quota"];
export type Plan = Schemas["Plan"];
export type Staff = Schemas["Staff"];
export type Ticket = Schemas["Ticket"];
export type CreditsError = Schemas["CreditsError"];

/** Standard paged envelope returned by list endpoints. */
export type PageBody<T> = {
  items?: T[];
  total?: number;
  page?: number;
  pageSize?: number;
};

export class DoorsApiError extends Error {
  readonly status?: number;
  readonly path?: string;

  constructor(message: string, status?: number, path?: string) {
    super(message);
    this.name = "DoorsApiError";
    this.status = status;
    this.path = path;
  }
}

export type QueryValue = string | number | boolean | null | undefined;

export interface DoorsClientOptions {
  /** API origin, e.g. http://127.0.0.1:8091 (trailing slash tolerated). */
  baseUrl: string;
  /** Bearer token (staff/admin session or user JWT). */
  token?: string;
  /** X-Api-Key for metered public routes. */
  apiKey?: string;
  /** X-Admin-Token for the bootstrap admin credential. */
  adminToken?: string;
  /** Injectable fetch (defaults to global fetch). */
  fetchImpl?: typeof fetch;
  /** Default cache mode for requests (defaults to "no-store"). */
  cache?: RequestCache;
}

export interface RequestOptions {
  query?: Record<string, QueryValue>;
  body?: unknown;
  headers?: Record<string, string>;
  token?: string;
  signal?: AbortSignal;
  cache?: RequestCache;
}

function buildUrl(base: string, path: string, query?: Record<string, QueryValue>): string {
  const url = `${base}${path}`;
  if (!query) return url;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v === undefined || v === null) continue;
    params.set(k, String(v));
  }
  const qs = params.toString();
  if (!qs) return url;
  return url.includes("?") ? `${url}&${qs}` : `${url}?${qs}`;
}

export function createDoorsClient(opts: DoorsClientOptions) {
  const base = opts.baseUrl.replace(/\/$/, "");
  const doFetch = opts.fetchImpl ?? fetch;
  const defaultCache = opts.cache ?? "no-store";

  async function request<T = unknown>(
    method: string,
    path: string,
    init?: RequestOptions
  ): Promise<{ ok: boolean; status: number; data: T }> {
    const headers: Record<string, string> = {
      Accept: "application/json",
      ...(init?.body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(init?.headers ?? {}),
    };
    const token = init?.token ?? opts.token;
    if (token) headers.Authorization = `Bearer ${token}`;
    if (opts.apiKey) headers["X-Api-Key"] = opts.apiKey;
    if (opts.adminToken) headers["X-Admin-Token"] = opts.adminToken;

    const res = await doFetch(buildUrl(base, path, init?.query), {
      method,
      headers,
      body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
      cache: init?.cache ?? defaultCache,
      signal: init?.signal,
    });
    const data = (await res.json().catch(() => ({}))) as T;
    return { ok: res.ok, status: res.status, data };
  }

  /** GET returning parsed JSON; returns null on 404, throws on other non-2xx. */
  async function getJson<T>(path: string, init?: RequestOptions): Promise<T | null> {
    let res: { ok: boolean; status: number; data: T };
    try {
      res = await request<T>("GET", path, init);
    } catch (err) {
      throw new DoorsApiError(err instanceof Error ? err.message : "Network error", undefined, path);
    }
    if (res.status === 404) return null;
    if (!res.ok) throw new DoorsApiError(`HTTP ${res.status}`, res.status, path);
    return res.data;
  }

  /** Fetch all pages (API max pageSize=100) of a list endpoint. */
  async function getAllPages<T>(
    path: string,
    init?: RequestOptions & { pageSize?: number }
  ): Promise<{ items: T[]; total: number }> {
    const pageSize = init?.pageSize ?? 100;
    const items: T[] = [];
    let total = 0;
    for (let page = 1; page <= 50; page += 1) {
      const res = await request<PageBody<T>>("GET", path, {
        ...init,
        query: { ...(init?.query ?? {}), page, pageSize },
      });
      if (!res.ok) throw new DoorsApiError(`HTTP ${res.status}`, res.status, path);
      const batch = res.data.items ?? [];
      total = res.data.total ?? total;
      items.push(...batch);
      if (batch.length < pageSize || items.length >= (res.data.total ?? Infinity)) break;
    }
    return { items, total: total || items.length };
  }

  return {
    baseUrl: base,
    request,
    get: <T = unknown>(path: string, init?: RequestOptions) => request<T>("GET", path, init),
    post: <T = unknown>(path: string, init?: RequestOptions) => request<T>("POST", path, init),
    put: <T = unknown>(path: string, init?: RequestOptions) => request<T>("PUT", path, init),
    patch: <T = unknown>(path: string, init?: RequestOptions) => request<T>("PATCH", path, init),
    delete: <T = unknown>(path: string, init?: RequestOptions) => request<T>("DELETE", path, init),
    getJson,
    getAllPages,
  };
}

export type DoorsClient = ReturnType<typeof createDoorsClient>;
