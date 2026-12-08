// Data layer and report logic against a stubbed CoinMarketCap.
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { scan, assetReport, buildCart, withLive } from "../lib/report.ts";

process.env.CMC_API_KEY = "test-key";
const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

const ok = (data: unknown) => Response.json({ status: { error_code: "0" }, data });
const refuse = (status: number, message: string) =>
  Response.json({ status: { error_code: "1006", error_message: message } }, { status });

const token = (id: number, symbol: string, price: number | null) =>
  ({ crypto_id: id, symbol, name: symbol, price, volume_24h: 50_000, market_cap: null });
const asset = {
  rwa_id: 7, name: "Acme", symbol: "ACME", asset_type: "stock", has_tokens: true,
  tokens: [token(1, "A", 100), token(2, "B", 102), token(3, "NOPRICE", null)],
};
const days = (price: number) => ({
  quotes: Array.from({ length: 14 }, (_, i) => ({ timestamp: `2026-11-${10 + i}T00:00:00Z`, quote: { USD: { price } } })),
});

function stub(overrides: Record<string, () => Response> = {}) {
  const routes: Record<string, () => Response> = {
    "assets/list": () => ok({ rwa_assets: [asset] }),
    "quotes/latest": () => ok({ rwa_assets: [asset] }),
    "quotes/historical": () => ok({ 1: { id: 1, ...days(100) }, 2: { id: 2, ...days(102) } }),
    "market-pairs": () => refuse(403, "plan does not support this endpoint"),
    ...overrides,
  };
  globalThis.fetch = (async (url: string) =>
    routes[Object.keys(routes).find((k) => url.includes(k))!]()) as typeof fetch;
}

test("scan ranks the gap and judges it from history", async () => {
  stub();
  const { rows } = await scan();
  assert.equal(rows[0].cheapest.symbol, "A");
  assert.equal(rows[0].verdict?.pattern, "always there");
});

test("a refused pairs endpoint leaves the report intact", async () => {
  stub();
  const report = await assetReport(7);
  assert.match(report!.pairsError!, /403/);
  assert.equal(report!.comparison.dearest?.symbol, "B");
});

test("a failed history call loses only the verdict", async () => {
  stub({ "quotes/historical": () => refuse(429, "rate limit") });
  const { rows } = await scan();
  assert.equal(rows[0].verdict, null);
  assert.equal(rows[0].spreadPct, 2);
});

test("an HTML error page is reported clearly", async () => {
  stub({ "assets/list": () => new Response("<html>bad gateway</html>", { status: 502 }) });
  await assert.rejects(scan, /502: response was not JSON/);
});

test("a network failure is reported clearly", async () => {
  globalThis.fetch = (async () => { throw new TypeError("fetch failed"); }) as typeof fetch;
  await assert.rejects(scan, /Could not reach CoinMarketCap/);
});

test("an unknown asset id gives null", async () => {
  stub({ "quotes/latest": () => ok({ rwa_assets: [] }) });
  assert.equal(await assetReport(999), null);
});

test("a cart finds assets by symbol and survives missing links", async () => {
  stub({ "cryptocurrency/info": () => refuse(500, "down") });
  const cart = await buildCart([{ query: "ACME", amount: 100 }, { query: "NOPE", amount: 5 }]);
  assert.equal(cart.lines[0].token.symbol, "A");
  assert.equal(cart.lines[0].links, null);
  assert.equal(cart.problems[0].query, "NOPE");
});

test("only https issuer pages become links", async () => {
  stub({ "cryptocurrency/info": () => ok({ 1: { id: 1, slug: "a", urls: { website: ["javascript:alert(1)"] } } }) });
  const cart = await buildCart([{ query: "ACME", amount: 100 }]);
  assert.deepEqual(cart.lines[0].links, { cmcPage: "https://coinmarketcap.com/currencies/a/", issuerPage: null });
});

test("the price chart ends on the live price", () => {
  const history = { days: ["2026-12-06", "2026-12-07"], cheap: [1, 2], dear: [3, 4], volume: [5, 6] };
  const live = (price: number) => ({ price, volume24h: 9 }) as never;
  assert.deepEqual(withLive(history, live(10), live(11), "2026-12-08").cheap, [1, 2, 10]);
  assert.deepEqual(withLive(history, live(10), live(11), "2026-12-07").cheap, [1, 10]);
});
