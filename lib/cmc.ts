// Server-only CoinMarketCap client. The API key never reaches the browser.
import { readFile } from "node:fs/promises";
import type { DailyPrice, Token } from "./parity.ts";

const BASE = "https://pro-api.coinmarketcap.com";
const CACHE_SECONDS = 300;
// Daily history changes once a day, so it can be held much longer.
const HISTORY_CACHE_SECONDS = 6 * 60 * 60;
const TIMEOUT_MS = 10_000;

/** What was actually sent and received, shown in the UI as proof of a live call. */
export type Evidence = { request: string; status: number; response: string };

type Result<T> = { data: T; evidence: Evidence };

/** Development only: replay responses saved by `npm run record`, spending no credits. */
export const usingSaved = process.env.CMC_FIXTURES === "1" && process.env.NODE_ENV !== "production";

const SAVED: Record<string, string> = {
  "/v5/real-world-assets/assets/list": "assets-list",
  "/v5/real-world-assets/quotes/latest": "quotes-latest",
  "/v5/real-world-assets/market-pairs/list": "market-pairs",
  "/v3/cryptocurrency/quotes/historical": "history",
  "/v2/cryptocurrency/info": "info",
};

async function saved<T>(path: string): Promise<Result<T>> {
  const body = JSON.parse(await readFile(`fixtures/${SAVED[path]}.json`, "utf8"));
  if (Number(body.status.error_code) !== 0) throw new Error(`CMC (saved): ${body.status.error_message}`);
  return {
    data: body.data as T,
    evidence: {
      request: `SAVED RESPONSE for ${path}, recorded ${body.status.timestamp}`,
      status: 200,
      response: JSON.stringify(body, null, 2).slice(0, 4000),
    },
  };
}

async function cmc<T>(path: string, params: Record<string, string | number>, ttl = CACHE_SECONDS): Promise<Result<T>> {
  if (usingSaved) return saved<T>(path);
  const key = process.env.CMC_API_KEY;
  if (!key) throw new Error("CMC_API_KEY is not set. Add it to .env.local.");

  const url = `${BASE}${path}?${new URLSearchParams(
    Object.entries(params).map(([k, v]) => [k, String(v)]),
  )}`;
  let res: Response;
  try {
    res = await fetch(url, {
      headers: { "X-CMC_PRO_API_KEY": key, Accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      next: { revalidate: ttl },
    } as RequestInit);
  } catch (error) {
    throw new Error(`Could not reach CoinMarketCap (${(error as Error).name}).`);
  }
  // Gateways answer with HTML when something is wrong, so a failed parse is expected.
  const body = await res.json().catch(() => null);
  if (!body) throw new Error(`CMC ${res.status}: response was not JSON.`);
  // error_code is a number on v1 and a string on v5.
  if (!res.ok || Number(body.status?.error_code ?? 0) !== 0 || !body.data) {
    throw new Error(`CMC ${res.status}: ${body.status?.error_message || res.statusText || "no data"}`);
  }

  return {
    data: body.data as T,
    evidence: {
      request: `GET ${url}`,
      status: res.status,
      response: JSON.stringify(body, null, 2).slice(0, 4000),
    },
  };
}

type RawToken = {
  symbol: string;
  name: string;
  price: number | null;
  crypto_id: number;
  issuer_name?: string;
  market_cap: number | null;
  volume_24h: number | null;
};

export type RawAsset = {
  rwa_id: number;
  name: string;
  symbol: string;
  asset_type: string;
  has_tokens?: boolean;
  tokenized_market_cap?: number | null;
  tokenized_volume_24h?: number | null;
  tokens?: RawToken[];
};

export type MarketPair = {
  exchange: { name: string; slug: string };
  market_pair: string;
  quotes?: { price: number | null; volume_24h: number | null }[];
};

export const toTokens = (asset: RawAsset): Token[] =>
  (asset.tokens ?? []).map((t) => ({
    symbol: t.symbol,
    name: t.name,
    issuer: t.issuer_name ?? "Unknown issuer",
    cryptoId: t.crypto_id,
    price: t.price ?? 0,
    volume24h: t.volume_24h ?? 0,
    marketCap: t.market_cap ?? 0,
  }));

export const topAssets = (limit = 60) =>
  cmc<{ rwa_assets: RawAsset[] }>("/v5/real-world-assets/assets/list", {
    sort: "tokenized_volume_24h",
    sort_dir: "desc",
    limit,
  });

export const quotes = (ids: number[]) =>
  cmc<{ rwa_assets: RawAsset[] }>("/v5/real-world-assets/quotes/latest", {
    rwa_id: ids.join(","),
    skip_invalid: "true",
  });

/**
 * The scanner's two calls, shared with the asset pages so opening one costs no extra credits.
 * Ids are sorted so a change in volume ranking does not create a new cache entry.
 */
export async function board() {
  const list = await topAssets();
  const ids = list.data.rwa_assets.filter((a) => a.has_tokens !== false).map((a) => a.rwa_id);
  if (ids.length === 0) throw new Error("CMC returned no tokenised assets.");
  const live = await quotes(ids.sort((a, b) => a - b));
  return { assets: live.data.rwa_assets, calls: [list.evidence, live.evidence] };
}

/** One asset, taken from the board when possible. */
export async function oneAsset(id: number) {
  const { assets, calls } = await board();
  const found = assets.find((a) => a.rwa_id === id);
  if (found) return { asset: found, calls };
  const live = await quotes([id]);
  return { asset: live.data.rwa_assets.find((a) => a.rwa_id === id), calls: [live.evidence] };
}

export const marketPairs = (id: number) =>
  cmc<{ market_pairs: MarketPair[] }>("/v5/real-world-assets/market-pairs/list", {
    rwa_id: id,
    sort: "volume_24h",
    sort_dir: "desc",
    limit: 100,
  });

type RawHistory = { id: number; quotes?: { timestamp: string; quote: { USD?: { price: number | null; volume_24h?: number | null } } }[] };

/** Daily USD prices per token id. */
export async function tokenHistory(ids: number[], days = 14) {
  const { data, evidence } = await cmc<Record<string, RawHistory> | RawHistory>(
    "/v3/cryptocurrency/quotes/historical",
    { id: [...ids].sort((a, b) => a - b).join(","), interval: "daily", count: days },
    HISTORY_CACHE_SECONDS,
  );
  // A single id comes back unwrapped on some CMC endpoints; accept both shapes.
  const entries = "quotes" in data ? [data as RawHistory] : Object.values(data as Record<string, RawHistory>);
  const series = new Map<number, DailyPrice[]>(
    entries.map((e) => [
      e.id,
      (e.quotes ?? []).map((q) => ({
        day: q.timestamp.slice(0, 10),
        price: q.quote.USD?.price ?? 0,
        volume: q.quote.USD?.volume_24h ?? 0,
      })),
    ]),
  );
  return { series, evidence };
}

export const quotesBySymbol = (symbols: string[]) =>
  cmc<{ rwa_assets: RawAsset[] }>("/v5/real-world-assets/quotes/latest", {
    symbol: [...symbols].sort().join(","),
    skip_invalid: "true",
  });

export type TokenLinks = { cmcPage: string; issuerPage: string | null };

type RawInfo = { id: number; slug?: string; urls?: { website?: string[] } };

/** Where to read about each token. Links change rarely, so they are cached like history. */
export async function tokenLinks(ids: number[]) {
  const { data, evidence } = await cmc<Record<string, RawInfo>>(
    "/v2/cryptocurrency/info",
    { id: [...ids].sort((a, b) => a - b).join(","), aux: "urls" },
    HISTORY_CACHE_SECONDS,
  );
  const links = new Map<number, TokenLinks>();
  for (const info of Object.values(data)) {
    if (!info.slug) continue;
    const site = info.urls?.website?.[0];
    links.set(info.id, {
      cmcPage: `https://coinmarketcap.com/currencies/${encodeURIComponent(info.slug)}/`,
      // Third-party data, so only an https address is ever turned into a link.
      issuerPage: site?.startsWith("https://") ? site : null,
    });
  }
  return { links, evidence };
}
