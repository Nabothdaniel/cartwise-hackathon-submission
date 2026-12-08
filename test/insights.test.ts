import { test } from "node:test";
import assert from "node:assert/strict";
import { overview } from "../lib/insights.ts";

test("overview counts tokens by status and splits volume by issuer", () => {
  const token = (symbol: string, issuer_name: string, price: number, volume_24h: number) =>
    ({ symbol, name: symbol, issuer_name, price, volume_24h, market_cap: 0, crypto_id: 0 });
  const o = overview([
    { rwa_id: 1, name: "A", symbol: "A", asset_type: "stock",
      tokens: [token("X", "one", 100, 300_000), token("Y", "two", 101, 100_000), token("Z", "two", 100, 1)] },
  ]);
  assert.equal(o.comparable, 2);
  assert.equal(o.thin, 1);
  assert.equal(o.issuers[0].issuer, "one");
  assert.equal(o.issuers[0].share.toFixed(2), "0.75");
});
