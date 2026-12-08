import { test } from "node:test";
import assert from "node:assert/strict";
import { compare, dailyGaps, judgeGap, type Token } from "../lib/parity.ts";

const token = (symbol: string, price: number, volume24h: number): Token => ({
  symbol, price, volume24h, name: symbol, issuer: symbol, cryptoId: 0, marketCap: 0,
});

test("spread runs from cheapest to dearest liquid token", () => {
  const c = compare([token("B", 101, 50_000), token("A", 100, 90_000)]);
  assert.equal(c.cheapest?.symbol, "A");
  assert.equal(c.spreadPct, 1);
});

test("thin tokens never set the best price", () => {
  const c = compare([token("A", 100, 90_000), token("B", 101, 50_000), token("THIN", 50, 3)]);
  assert.equal(c.cheapest?.symbol, "A");
  assert.deepEqual(c.thin.map((t) => t.symbol), ["THIN"]);
});

test("a gram-priced token is not compared with ounce tokens", () => {
  const c = compare([token("OZ1", 4000, 900_000), token("OZ2", 4010, 500_000), token("GRAM", 129, 50_000)]);
  assert.deepEqual(c.differentUnit.map((t) => t.symbol), ["GRAM"]);
  assert.equal(c.spreadPct, 0.25);
});

test("one token or none gives no spread", () => {
  assert.equal(compare([token("A", 100, 90_000)]).spreadPct, null);
  assert.equal(compare([]).spreadPct, null);
});

const steady = (v: number) => Array(14).fill(v);

test("a gap that is there every day is not news", () => {
  assert.equal(judgeGap(1.45, steady(1.4)).pattern, "always there");
});

test("a normally tight pair that opens up is flagged", () => {
  assert.equal(judgeGap(1.68, steady(0.1)).pattern, "wider than usual");
});

test("a gap that flips direction daily is ordinary", () => {
  const noisy = [0.2, -0.7, -1.4, -0.7, -0.9, 0.5, 0.1, -1.5, -0.9, 0, 0.9, 0.5, -0.5, -1.3];
  assert.equal(judgeGap(1.2, noisy).pattern, "ordinary");
});

test("one bad print does not change the usual gap", () => {
  assert.equal(judgeGap(0.1, [...steady(0.1), -9.3]).usualPct, 0.1);
});

test("too little history gives no claim", () => {
  assert.equal(judgeGap(5, [1, 1, 1]).pattern, "not enough history");
});

test("daily gaps only use days both tokens traded", () => {
  const gaps = dailyGaps(
    [{ day: "1", price: 100 }, { day: "2", price: 100 }, { day: "3", price: 0 }],
    [{ day: "1", price: 101 }, { day: "3", price: 101 }],
  );
  assert.deepEqual(gaps.map((g) => g.toFixed(2)), ["1.00"]);
});

test("wrapped, bridged and pre-IPO tokens are never recommended", () => {
  const c = compare([
    token("A", 100, 90_000),
    { ...token("WAX", 90, 90_000), name: "Wrapped Acme Tokenized stock (xStock)" },
    { ...token("preA", 91, 90_000), name: "Acme \nPre-IPO stock (Republic)" },
    token("XAUT0", 92, 90_000),
  ]);
  assert.equal(c.cheapest?.symbol, "A");
  assert.equal(c.indirect.length, 3);
});
