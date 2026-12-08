// Saves one real response per endpoint into fixtures/ for `npm run dev:saved`.
import { mkdir, writeFile } from "node:fs/promises";

const BASE = "https://pro-api.coinmarketcap.com";

async function record(name, path) {
  const res = await fetch(`${BASE}${path}`, { headers: { "X-CMC_PRO_API_KEY": process.env.CMC_API_KEY } });
  const body = await res.json();
  await writeFile(`fixtures/${name}.json`, JSON.stringify(body));
  console.log(name, res.status, `${body.status?.credit_count ?? 0} credit(s)`);
  return body;
}

await mkdir("fixtures", { recursive: true });
const list = await record("assets-list", "/v5/real-world-assets/assets/list?sort=tokenized_volume_24h&sort_dir=desc&limit=60");
const ids = list.data.rwa_assets.filter((a) => a.has_tokens !== false).map((a) => a.rwa_id);
const live = await record("quotes-latest", `/v5/real-world-assets/quotes/latest?rwa_id=${ids.sort((a, b) => a - b)}&skip_invalid=true`);
await record("market-pairs", `/v5/real-world-assets/market-pairs/list?rwa_id=${ids[0]}&limit=100`);

// History for the token pairs behind the ten widest gaps.
const { rank } = await import("../lib/report.ts");
const pairIds = rank(live.data.rwa_assets).slice(0, 10).flatMap((r) => [r.cheapest.cryptoId, r.dearest.cryptoId]);
await record("history", `/v3/cryptocurrency/quotes/historical?id=${pairIds}&interval=daily&count=14`);

// Token links for every comparable token, so any saved shopping list has them.
const { compare } = await import("../lib/parity.ts");
const { toTokens } = await import("../lib/cmc.ts");
const every = live.data.rwa_assets.flatMap((a) => compare(toTokens(a)).comparable.map((t) => t.cryptoId));
await record("info", `/v2/cryptocurrency/info?id=${every}&aux=urls`);
