// Turns a pick into the one thing a buyer needs to know. Pure: no I/O.
import type { Pick } from "./basket.ts";
import type { Pattern } from "./parity.ts";

/** Below this a price difference is not worth choosing on. */
export const NOTABLE_PCT = 0.5;

export type Decision = { call: "Clear pick" | "Close call" | "Check first"; why: string };

export function decide(pick: Pick, pattern: Pattern | null): Decision {
  const { token, popular, movedFrom, runnerUp } = pick;
  if (movedFrom) {
    return { call: "Check first", why: `Not the cheapest: it was chosen so you do not depend too much on ${movedFrom.issuer}.` };
  }
  const edge = (popular.price / token.price - 1) * 100;
  if (edge >= NOTABLE_PCT) {
    if (pattern === "always there") {
      return { call: "Check first", why: `It is almost always cheaper than ${popular.symbol}. Find out what it lacks, such as dividends or redemption rights.` };
    }
    return { call: "Clear pick", why: `${edge.toFixed(2)}% cheaper than the most-traded token, with enough trading for your order.` };
  }
  if (!runnerUp) {
    return { call: "Check first", why: "Only one token trades enough for this order, so there is nothing to compare it with." };
  }
  return { call: "Close call", why: "The leading tokens are within 0.5% of each other. Choose the issuer you trust and can actually buy from." };
}
