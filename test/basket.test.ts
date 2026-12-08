import { test } from "node:test";
import assert from "node:assert/strict";
import { parseOrder, planBasket, type Wanted } from "../lib/basket.ts";
import type { Token } from "../lib/parity.ts";

const token = (symbol: string, issuer: string, price: number, volume24h = 1_000_000): Token => ({
  symbol, issuer, price, volume24h, name: symbol, cryptoId: 0, marketCap: 0,
});
const want = (query: string, amount: number, tokens: Token[]): Wanted => ({
  query, amount, tokens, assetName: query, assetSymbol: query,
});

test("picks the cheapest token and reports the difference from the most traded", () => {
  const [p] = planBasket([want("X", 1000, [token("BIG", "a", 101, 9e6), token("CHEAP", "b", 100)])]).picks;
  assert.equal(p.token.symbol, "CHEAP");
  assert.equal(p.units, 10);
  assert.equal(p.savingVsPopular.toFixed(2), "10.00");
});

test("a token that trades too little for the order is passed over", () => {
  const [p] = planBasket([want("X", 1000, [token("SMALL", "a", 99, 50_000), token("DEEP", "b", 100)])]).picks;
  assert.equal(p.token.symbol, "DEEP");
  assert.equal(p.skipped.tooSmallForOrder, 1);
});

test("an order no token can absorb is a problem, not a pick", () => {
  const basket = planBasket([want("X", 1_000_000, [token("A", "a", 100)])]);
  assert.equal(basket.picks.length, 0);
  assert.match(basket.problems[0].reason, /order this size/);
});

test("the issuer cap moves a line to another issuer and records the cost", () => {
  const tokens = () => [token("A", "alpha", 100), token("B", "beta", 101, 9e6)];
  const basket = planBasket([want("X", 500, tokens()), want("Y", 500, tokens())], 0.5);
  assert.deepEqual(basket.issuers.map((i) => i.share), [0.5, 0.5]);
  assert.equal(basket.picks[1].movedFrom?.symbol, "A");
  assert.equal(basket.capMissed, false);
});

test("an impossible cap is reported", () => {
  const basket = planBasket([want("X", 500, [token("A", "alpha", 100)])], 0.5);
  assert.equal(basket.picks.length, 1);
  assert.equal(basket.capMissed, true);
});

test("order text is read, added together and validated", () => {
  assert.deepEqual(parseOrder(["aapl=400", "AAPL=$1,000"]), [{ query: "AAPL", amount: 1400 }]);
  for (const bad of [[], ["AAPL"], ["AAPL=-5"], ["AAPL=abc"], ["=5"]]) assert.throws(() => parseOrder(bad));
});
