// Turns "this much of these assets" into "buy these tokens". Pure: no I/O.
import { compare, type Token } from "./parity.ts";

export type Wanted = { query: string; assetName: string; assetSymbol: string; amount: number; tokens: Token[] };

export type Pick = {
  assetName: string;
  assetSymbol: string;
  amount: number;
  token: Token;
  units: number;
  /** The most-traded token: what a buyer would most likely have picked unaided. */
  popular: Token;
  /** Dollars of extra value against buying `popular`. Negative when issuer spreading costs money. */
  savingVsPopular: number;
  runnerUp: Token | null;
  /** Every token that could fill this order, cheapest first. */
  options: Token[];
  skipped: { thin: number; differentUnit: number; indirect: number; tooSmallForOrder: number };
  /** Set when the issuer cap moved this line off its cheapest token. */
  movedFrom: Token | null;
};

export type Problem = { query: string; reason: string };

export type Basket = {
  picks: Pick[];
  problems: Problem[];
  total: number;
  totalSaving: number;
  issuers: { issuer: string; amount: number; share: number }[];
  /** True when a cap was asked for and could not be met. */
  capMissed: boolean;
};

/** An order should be a small part of a day's trading: at most 1% here. */
export const VOLUME_MULTIPLE = 100;

export function planBasket(wanted: Wanted[], maxIssuerShare = 1): Basket {
  const total = wanted.reduce((sum, w) => sum + w.amount, 0);
  const cap = total * maxIssuerShare + 1e-9;
  const spent = new Map<string, number>();
  const picks: Pick[] = [];
  const problems: Problem[] = [];

  // Largest orders first: they are the hardest to fit under an issuer cap.
  for (const w of [...wanted].sort((a, b) => b.amount - a.amount)) {
    const c = compare(w.tokens);
    const usable = c.comparable.filter((t) => t.volume24h >= w.amount * VOLUME_MULTIPLE);
    if (usable.length === 0) {
      problems.push({
        query: w.query,
        reason: c.comparable.length
          ? "No token trades enough in a day for an order this size."
          : "No token with enough trading to trust its price.",
      });
      continue;
    }

    const used = (t: Token) => spent.get(t.issuer) ?? 0;
    const fits = usable.find((t) => used(t) + w.amount <= cap);
    // Nothing fits: take whichever issuer holds the least so far.
    const token = fits ?? [...usable].sort((a, b) => used(a) - used(b) || a.price - b.price)[0];
    spent.set(token.issuer, used(token) + w.amount);

    const popular = [...c.comparable].sort((a, b) => b.volume24h - a.volume24h)[0];
    picks.push({
      assetName: w.assetName,
      assetSymbol: w.assetSymbol,
      amount: w.amount,
      token,
      units: w.amount / token.price,
      popular,
      savingVsPopular: w.amount * (popular.price / token.price - 1),
      runnerUp: usable.find((t) => t !== token) ?? null,
      options: usable,
      skipped: {
        thin: c.thin.length,
        differentUnit: c.differentUnit.length,
        indirect: c.indirect.length,
        tooSmallForOrder: c.comparable.length - usable.length,
      },
      movedFrom: token === usable[0] ? null : usable[0],
    });
  }

  const bought = picks.reduce((sum, p) => sum + p.amount, 0);
  const issuers = [...spent]
    .map(([issuer, amount]) => ({ issuer, amount, share: amount / bought }))
    .sort((a, b) => b.amount - a.amount);

  return {
    picks,
    problems,
    total,
    totalSaving: picks.reduce((sum, p) => sum + p.savingVsPopular, 0),
    issuers,
    capMissed: [...spent.values()].some((amount) => amount > cap),
  };
}

export const MAX_LINES = 12;

/** Reads lines such as "AAPL=400" or "gold=1,000". Repeated assets are added together. */
export function parseOrder(entries: string[]): { query: string; amount: number }[] {
  const order = new Map<string, number>();
  for (const entry of entries) {
    const [name, value, ...rest] = entry.split("=");
    const query = name.trim().toUpperCase();
    const amount = Number((value ?? "").replace(/[$,\s]/g, ""));
    if (!query || rest.length || !Number.isFinite(amount) || amount <= 0) {
      throw new Error(`Could not read "${entry}". Write it as ASSET=AMOUNT, for example AAPL=400.`);
    }
    order.set(query, (order.get(query) ?? 0) + amount);
  }
  if (order.size === 0) throw new Error("Add at least one asset, for example AAPL=400.");
  if (order.size > MAX_LINES) throw new Error(`At most ${MAX_LINES} assets in one list.`);
  return [...order].map(([query, amount]) => ({ query, amount }));
}
