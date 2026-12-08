import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { Builder } from "../components/builder.tsx";
import { CountUp } from "../components/count-up.tsx";
import { Badge, Card, PatternBadge, Shell } from "../components/ui/index.tsx";
import { Help, Path } from "../components/guide.tsx";
import { Failure } from "../components/ui/data.tsx";
import { compactUsd, pct, usd } from "../lib/format.ts";
import { overview } from "../lib/insights.ts";
import { paginate } from "../lib/paginate.ts";
import { HISTORY_ROWS, scan } from "../lib/report.ts";

export const dynamic = "force-dynamic";

const TYPES = ["stock", "etf", "commodity", "government_security"];

type Search = { type?: string; q?: string; add?: string; page?: string };

export default async function Dashboard({ searchParams }: { searchParams: Promise<Search> }) {
  const { type, q = "", add, page } = await searchParams;
  const starter = add && /^[A-Za-z0-9.]{1,10}$/.test(add) ? add.toUpperCase() : undefined;
  let result;
  try {
    result = await scan();
  } catch (error) {
    return (
      <Shell title="Dashboard" current="/">
        <Failure error={error} />
        <Builder key={starter} add={starter} />
      </Shell>
    );
  }
  const { rows, assets, scanned } = result;
  const o = overview(assets);
  const needle = q.trim().toLowerCase();
  const shown = rows.filter(
    (r) =>
      (!type || r.asset.asset_type === type) &&
      (!needle || `${r.asset.name} ${r.asset.symbol}`.toLowerCase().includes(needle)),
  );
  const checked = rows.slice(0, HISTORY_ROWS);
  const widest = rows[0];
  const list = paginate(shown, page);
  // Keeps the filter and search while moving between pages.
  const pageLink = (n: number) => {
    const query = new URLSearchParams();
    if (type) query.set("type", type);
    if (q) query.set("q", q);
    if (n > 1) query.set("page", String(n));
    return `/${query.size ? `?${query}` : ""}#all`;
  };
  const unusual = checked.find((r) => r.verdict?.pattern === "wider than usual");
  const builtIn = checked.find((r) => r.verdict?.pattern === "always there");

  return (
    <Shell title="Dashboard" current="/">
      <Path />

      <div className="figures rise">
        {widest && (
          <a href={`/asset/${widest.asset.rwa_id}`}>
            <span>Widest gap today</span>
            <CountUp value={widest.spreadPct} suffix="%" />
            <small>{widest.asset.name}</small>
          </a>
        )}
        <a href="#all">
          <span>Assets compared</span>
          <CountUp value={rows.length} decimals={0} />
          <small>of the {scanned} most traded</small>
        </a>
        <a href="/analytics">
          <span>Tokens usable</span>
          <CountUp value={o.usableShare * 100} suffix="%" decimals={0} />
          <small>
            {o.comparable} of {o.listed} listed
          </small>
        </a>
        <a href="/analytics">
          <span>Traded in 24 hours</span>
          <CountUp value={o.totalVolume / 1e9} prefix="$" suffix="B" decimals={1} />
          <small>
            across {o.issuers.length} issuers · see analytics <ArrowRight className="icon" aria-hidden="true" />
          </small>
        </a>
      </div>
      <div className="start">
        <Card className="rise">
          <h2>Start here: which token should you buy?</h2>
          <Builder key={starter} add={starter} />
          <Help />
        </Card>
        <Card title="Worth knowing today" className="rise d1">
          <ul className="insights">
            {unusual && (
              <li>
                <PatternBadge pattern="wider than usual" />
                <a href={`/asset/${unusual.asset.rwa_id}`}>
                  <b>{unusual.asset.name}</b>: tokens differ by {pct(unusual.spreadPct)}, more than normal. Compare before
                  buying.
                </a>
              </li>
            )}
            {builtIn && (
              <li>
                <PatternBadge pattern="always there" />
                <a href={`/asset/${builtIn.asset.rwa_id}`}>
                  <b>{builtIn.asset.name}</b>: a {pct(builtIn.spreadPct)} gap that never closes. The cheaper token may give
                  you less.
                </a>
              </li>
            )}
            <li>
              <Badge>{o.indirect + o.differentUnit} traps</Badge>
              <span>wrapped copies and different-unit tokens are hiding among these assets. Your list skips them.</span>
            </li>
            <li>
              <Badge>{o.thin} thin</Badge>
              <span>tokens barely trade, so their price may not be one you can get.</span>
            </li>
          </ul>
        </Card>
      </div>

      <Card className="rise d4">
        <div className="heading" id="all">
          <h2>All assets</h2>
          <nav className="seg">
            <a href="/#all" className={type ? "" : "on"}>
              All
            </a>
            {TYPES.filter((t) => rows.some((r) => r.asset.asset_type === t)).map((t) => (
              <a key={t} href={`/?type=${t}#all`} className={t === type ? "on" : ""}>
                {t.replace("_", " ")}
              </a>
            ))}
          </nav>
        </div>
        {shown.length === 0 ? (
          <p>
            Nothing matches “{q}” among the most-traded assets. <a href="/#all">Show all</a>, or enter its ticker in the list
            builder above.
          </p>
        ) : (
          <table className="stack">
            <thead>
              <tr>
                <th>Asset</th>
                <th>Cheapest</th>
                <th>Dearest</th>
                <th>Gap</th>
                <th>Against usual</th>
                <th>24h volume</th>
              </tr>
            </thead>
            <tbody>
              {list.rows.map(({ asset, cheapest, dearest, spreadPct, verdict }) => (
                <tr key={asset.rwa_id}>
                  <td data-label="Asset">
                    <a href={`/asset/${asset.rwa_id}`}>{asset.name}</a> <small>{asset.symbol}</small>
                  </td>
                  <td data-label="Cheapest">
                    {usd(cheapest.price)} <small>{cheapest.issuer}</small>
                  </td>
                  <td data-label="Dearest">
                    {usd(dearest.price)} <small>{dearest.issuer}</small>
                  </td>
                  <td data-label="Gap" className="gap">{pct(spreadPct)}</td>
                  <td data-label="Against usual">{verdict ? <PatternBadge pattern={verdict.pattern} /> : <small>not checked</small>}</td>
                  <td data-label="24h volume">{compactUsd(asset.tokenized_volume_24h ?? 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {list.pages > 1 && (
          <nav className="pager" aria-label="Pages of assets">
            <span>
              {list.from}–{list.to} of {list.total}
            </span>
            <div>
              {list.page > 1 ? (
                <a href={pageLink(list.page - 1)}>
                  <ChevronLeft className="icon" aria-hidden="true" /> Previous
                </a>
              ) : (
                <i>
                  <ChevronLeft className="icon" aria-hidden="true" /> Previous
                </i>
              )}
              {Array.from({ length: list.pages }, (_, i) => i + 1).map((n) => (
                <a key={n} href={pageLink(n)} className={n === list.page ? "on" : "num"} aria-current={n === list.page ? "page" : undefined}>
                  {n}
                </a>
              ))}
              {list.page < list.pages ? (
                <a href={pageLink(list.page + 1)}>
                  Next <ChevronRight className="icon" aria-hidden="true" />
                </a>
              ) : (
                <i>
                  Next <ChevronRight className="icon" aria-hidden="true" />
                </i>
              )}
            </div>
          </nav>
        )}
      </Card>
    </Shell>
  );
}
