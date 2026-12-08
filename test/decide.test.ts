import { test } from "node:test";
import assert from "node:assert/strict";
import { decide } from "../lib/decide.ts";
import type { Pick } from "../lib/basket.ts";

const t = (symbol: string, price: number) => ({ symbol, price, issuer: symbol, name: symbol, cryptoId: 0, volume24h: 1, marketCap: 0 });
const pick = (price: number, over: Partial<Pick> = {}) =>
  ({ token: t("A", price), popular: t("B", 100), runnerUp: t("B", 100), movedFrom: null, ...over }) as Pick;

test("a real saving with normal history is a clear pick", () => {
  assert.equal(decide(pick(99), "ordinary").call, "Clear pick");
});
test("a saving that is always there asks the buyer to check", () => {
  assert.equal(decide(pick(99), "always there").call, "Check first");
});
test("near-identical prices are a close call", () => {
  assert.equal(decide(pick(99.9), null).call, "Close call");
});
test("a lone option or a moved pick is never called clear", () => {
  assert.equal(decide(pick(100, { runnerUp: null }), null).call, "Check first");
  assert.equal(decide(pick(99, { movedFrom: t("C", 98) }), null).call, "Check first");
});
