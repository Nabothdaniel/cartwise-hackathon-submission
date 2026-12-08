// Pure price-comparison logic. No I/O, so it can be unit tested.

export type Token = {
  symbol: string;
  name: string;
  issuer: string;
  cryptoId: number;
  price: number;
  volume24h: number;
  marketCap: number;
};

export type Comparison = {
  /** Tokens that can fairly be compared, cheapest first. */
  comparable: Token[];
  /** Too little 24h volume to trust the price. */
  thin: Token[];
  /** Price so far from the most-traded token that it is likely a different unit (e.g. gram vs ounce). */
  differentUnit: Token[];
  /** A copy of another token, or not the asset itself (wrapped, bridged, pre-IPO, derivative). */
  indirect: Token[];
  cheapest: Token | null;
  dearest: Token | null;
  /** (dearest - cheapest) / cheapest, as a percentage. Null with fewer than two comparable tokens. */
  spreadPct: number | null;
};

export const MIN_VOLUME_USD = 10_000;
export const MAX_DEVIATION = 0.2;

const INDIRECT_NAME = /\bwrapped\b|\bpre-?(ipo|market)\b|\bderivatives?\b/i;
/** Bridged copies whose name does not say so. */
const BRIDGED = new Set(["XAUT0"]);

export const isIndirect = (t: Token) => INDIRECT_NAME.test(t.name) || BRIDGED.has(t.symbol);

export function compare(tokens: Token[], minVolume = MIN_VOLUME_USD): Comparison {
  const indirect = tokens.filter((t) => t.price > 0 && isIndirect(t));
  const priced = tokens.filter((t) => t.price > 0 && !isIndirect(t));
  const liquid = priced.filter((t) => t.volume24h >= minVolume);
  const thin = priced.filter((t) => t.volume24h < minVolume);

  // The most-traded token is the best available reference: CMC returns no off-chain price.
  const anchor = [...liquid].sort((a, b) => b.volume24h - a.volume24h)[0];
  const near = (t: Token) => Math.abs(t.price / anchor.price - 1) <= MAX_DEVIATION;

  const comparable = anchor ? liquid.filter(near).sort((a, b) => a.price - b.price) : [];
  const differentUnit = anchor ? liquid.filter((t) => !near(t)) : [];

  const cheapest = comparable[0] ?? null;
  const dearest = comparable.at(-1) ?? null;
  const spreadPct =
    comparable.length >= 2 ? ((dearest!.price - cheapest!.price) / cheapest!.price) * 100 : null;

  return { comparable, thin, differentUnit, indirect, cheapest, dearest, spreadPct };
}

export type Pattern =
  /** Today's gap is well above what is normal for these two tokens. */
  | "wider than usual"
  /** The same token has been dearer almost every day, so the gap is probably built in. */
  | "always there"
  /** Moves around, or is small: nothing special about today. */
  | "ordinary"
  | "not enough history";

export type GapVerdict = { pattern: Pattern; usualPct: number | null; days: number };

export const MIN_HISTORY_DAYS = 7;
const MATERIAL_PCT = 0.5;

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};

export type DailyPrice = { day: string; price: number; volume?: number };

/** Gap of `dearer` over `cheaper`, in percent, for each day both have a price. */
export function dailyGaps(cheaper: DailyPrice[], dearer: DailyPrice[]): number[] {
  const high = new Map(dearer.map((p) => [p.day, p.price]));
  return cheaper
    .filter((p) => p.price > 0 && (high.get(p.day) ?? 0) > 0)
    .map((p) => (high.get(p.day)! / p.price - 1) * 100);
}

export function judgeGap(currentPct: number, history: number[]): GapVerdict {
  const days = history.length;
  if (days < MIN_HISTORY_DAYS) return { pattern: "not enough history", usualPct: null, days };

  // Medians, so that one bad print on a thin day does not decide the answer.
  const usualPct = median(history);
  const wobble = median(history.map((g) => Math.abs(g - usualPct)));
  const dearerShare = history.filter((g) => g > 0).length / days;

  const pattern: Pattern =
    currentPct > usualPct + Math.max(3 * wobble, MATERIAL_PCT)
      ? "wider than usual"
      : usualPct >= MATERIAL_PCT && dearerShare >= 0.9
        ? "always there"
        : "ordinary";

  return { pattern, usualPct, days };
}
