// Everything the pages need to say, decided here so the UI only has to draw it.
import {
  board, marketPairs, oneAsset, quotesBySymbol, tokenHistory, tokenLinks, toTokens,
  type Evidence, type MarketPair, type RawAsset, type TokenLinks,
} from "./cmc.ts";
import { planBasket, type Basket, type Pick, type Wanted } from "./basket.ts";
import { decide, NOTABLE_PCT, type Decision } from "./decide.ts";
import { compare, dailyGaps, judgeGap, type Comparison, type GapVerdict, type Token } from "./parity.ts";

/** History costs credits, so only the widest gaps are checked on the scanner. */
export const HISTORY_ROWS = 10;

export type Row = {
  asset: RawAsset;
  cheapest: Token;
  dearest: Token;
  spreadPct: number;
  verdict: GapVerdict | null;
  /** Daily gaps behind the verdict, oldest first. Empty when not checked. */
  gaps: number[];
};

export function rank(assets: RawAsset[]): Row[] {
  return assets
    .flatMap((asset) => {
      const { cheapest, dearest, spreadPct } = compare(toTokens(asset));
      return spreadPct === null ? [] : [{ asset, cheapest: cheapest!, dearest: dearest!, spreadPct, verdict: null, gaps: [] as number[] }];
    })
    .sort((a, b) => b.spreadPct - a.spreadPct);
}

/** Null when history cannot be fetched: the live comparison is still worth showing. */
async function checkHistory(cheapest: Token, dearest: Token, spreadPct: number) {
  try {
    const { series, evidence } = await tokenHistory([cheapest.cryptoId, dearest.cryptoId]);
    const gaps = dailyGaps(series.get(cheapest.cryptoId) ?? [], series.get(dearest.cryptoId) ?? []);
    const cheap = series.get(cheapest.cryptoId) ?? [];
    const dear = new Map((series.get(dearest.cryptoId) ?? []).map((p) => [p.day, p]));
    // Only days with both prices, so the two lines always line up.
    const both = cheap.filter((p) => p.price > 0 && (dear.get(p.day)?.price ?? 0) > 0);
    const prices = {
      days: both.map((p) => p.day),
      cheap: both.map((p) => p.price),
      dear: both.map((p) => dear.get(p.day)!.price),
      volume: both.map((p) => p.volume ?? 0),
    };
    return { verdict: judgeGap(spreadPct, gaps), gaps, prices, evidence };
  } catch (error) {
    console.error("history unavailable:", (error as Error).message);
    return null;
  }
}

export async function scan(): Promise<{ rows: Row[]; assets: RawAsset[]; scanned: number; calls: Evidence[] }> {
  const { assets, calls } = await board();
  const rows = rank(assets);
  const checked = await Promise.all(
    rows.slice(0, HISTORY_ROWS).map((r) => checkHistory(r.cheapest, r.dearest, r.spreadPct)),
  );
  checked.forEach((c, i) => {
    rows[i].verdict = c?.verdict ?? null;
    rows[i].gaps = c?.gaps ?? [];
  });
  const sample = checked.find((c) => c !== null);
  return { rows, assets, scanned: assets.length, calls: sample ? [...calls, sample.evidence] : calls };
}

export type AssetReport = {
  asset: RawAsset;
  comparison: Comparison;
  verdict: GapVerdict | null;
  /** Daily gap between the two tokens, oldest first. */
  gaps: number[];
  prices: Prices | null;
  pairs: MarketPair[];
  pairsError: string | null;
  calls: Evidence[];
};

type Prices = { days: string[]; cheap: number[]; dear: number[]; volume: number[] };

/** Ends the daily history on the live prices, so the chart agrees with the headline. */
export function withLive(p: Prices, cheapest: Token, dearest: Token, today = new Date().toISOString().slice(0, 10)): Prices {
  const keep = p.days.at(-1) === today ? -1 : p.days.length;
  return {
    days: [...p.days.slice(0, keep), today],
    cheap: [...p.cheap.slice(0, keep), cheapest.price],
    dear: [...p.dear.slice(0, keep), dearest.price],
    volume: [...p.volume.slice(0, keep), cheapest.volume24h],
  };
}

/** Null when CMC has no asset with this id. */
export async function assetReport(id: number): Promise<AssetReport | null> {
  const { asset, calls } = await oneAsset(id);
  if (!asset) return null;

  const comparison = compare(toTokens(asset));
  const { cheapest, dearest, spreadPct } = comparison;

  // Market pairs need a paid CMC plan, so a refusal must not take the page down.
  const [history, pairs] = await Promise.all([
    spreadPct === null ? null : checkHistory(cheapest!, dearest!, spreadPct),
    marketPairs(id).catch((error: Error) => error),
  ]);
  const refused = pairs instanceof Error;

  return {
    asset,
    comparison,
    verdict: history?.verdict ?? null,
    gaps: history?.gaps ?? [],
    prices: history ? withLive(history.prices, cheapest!, dearest!) : null,
    pairs: refused ? [] : (pairs.data.market_pairs ?? []),
    pairsError: refused ? pairs.message : null,
    calls: [...calls, ...(history ? [history.evidence] : []), ...(refused ? [] : [pairs.evidence])],
  };
}

export type CartLine = Pick & { decision: Decision; links: TokenLinks | null };
export type Cart = Omit<Basket, "picks"> & { lines: CartLine[]; calls: Evidence[] };

const matches = (query: string, a: RawAsset) => a.symbol.toUpperCase() === query;

/** Finds each asset: most-traded list first, then by symbol, then by part of the name. */
async function findAssets(queries: string[]) {
  const { assets, calls } = await board();
  const missing = queries.filter((q) => !assets.some((a) => matches(q, a)));
  let extra: RawAsset[] = [];
  if (missing.length) {
    // Only plain tickers are sent on; anything else can only be a name.
    const symbols = missing.filter((q) => /^[A-Z0-9.]{1,10}$/.test(q));
    if (symbols.length) {
      try {
        const found = await quotesBySymbol(symbols);
        extra = found.data.rwa_assets;
        calls.push(found.evidence);
      } catch (error) {
        console.error("symbol lookup failed:", (error as Error).message);
      }
    }
  }
  const find = (q: string) =>
    assets.find((a) => matches(q, a)) ??
    extra.find((a) => matches(q, a)) ??
    (q.length >= 4 ? assets.find((a) => a.name.toUpperCase().includes(q)) : undefined);
  return { find, calls };
}

/** History is only worth its credits when the price difference is large enough to matter. */
async function judgePick(pick: Pick): Promise<Decision> {
  const gap = (pick.popular.price / pick.token.price - 1) * 100;
  const history = pick.movedFrom || gap < NOTABLE_PCT ? null : await checkHistory(pick.token, pick.popular, gap);
  return decide(pick, history?.verdict.pattern ?? null);
}

export async function buildCart(order: { query: string; amount: number }[], maxIssuerShare = 1): Promise<Cart> {
  const { find, calls } = await findAssets(order.map((o) => o.query));

  const wanted: Wanted[] = [];
  const unknown: Basket["problems"] = [];
  for (const { query, amount } of order) {
    const asset = find(query);
    if (!asset) {
      unknown.push({ query, reason: "No tokenised asset found with that symbol or name." });
      continue;
    }
    // "AAPL" and "apple" are one asset and must become one line.
    const same = wanted.find((w) => w.assetSymbol === asset.symbol);
    if (same) same.amount += amount;
    else wanted.push({ query, amount, assetName: asset.name, assetSymbol: asset.symbol, tokens: toTokens(asset) });
  }

  const basket = planBasket(wanted, maxIssuerShare);
  const ids = basket.picks.map((p) => p.token.cryptoId);
  const [decisions, links] = await Promise.all([
    Promise.all(basket.picks.map(judgePick)),
    ids.length
      ? tokenLinks(ids).catch((error: Error) => {
          console.error("links unavailable:", error.message);
          return null;
        })
      : null,
  ]);
  if (links) calls.push(links.evidence);

  const { picks, ...rest } = basket;
  return {
    ...rest,
    problems: [...unknown, ...basket.problems],
    lines: picks.map((p, i) => ({ ...p, decision: decisions[i], links: links?.links.get(p.token.cryptoId) ?? null })),
    calls,
  };
}
