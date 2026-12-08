import { Builder } from "../components/builder.tsx";
import { CountUp } from "../components/count-up.tsx";
import { Badge, Card, PatternBadge, Shell } from "../components/ui/index.tsx";
import { Gauge, Skyline, Spark } from "../components/ui/charts.tsx";
import { Help, Path } from "../components/guide.tsx";
import { EvidencePanel, Failure } from "../components/ui/data.tsx";
import { compactUsd, pct, usd } from "../lib/format.ts";
import { overview } from "../lib/insights.ts";
import { HISTORY_ROWS, scan } from "../lib/report.ts";

export const dynamic = "force-dynamic";

const TYPES = ["stock", "etf", "commodity", "government_security"];

type Search = { type?: string; q?: string; add?: string };

export default async function Dashboard({ searchParams }: { searchParams: Promise<Search> }) {
  const { type, q = "", add } = await searchParams;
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
  const { rows, assets, scanned, calls } = result;
  const o = overview(assets);
  const needle = q.trim().toLowerCase();
  const shown = rows.filter(
    (r) =>
      (!type || r.asset.asset_type === type) &&
      (!needle || `${r.asset.name} ${r.asset.symbol}`.toLowerCase().includes(needle)),
  );
  const checked = rows.slice(0, HISTORY_ROWS);
  const patterns = [
    { name: "Wider than usual", note: "Today stands out from the last 14 days", color: "#6fbf00" },
    { name: "Always there", note: "One token is nearly always dearer", color: "#f6b933" },
    { name: "Ordinary", note: "Nothing special about today", color: "#8f76f0" },
  ].map((p) => ({ ...p, count: checked.filter((r) => r.verdict?.pattern === p.name.toLowerCase()).length }));
  const widest = rows[0];
  const unusual = checked.find((r) => r.verdict?.pattern === "wider than usual");
  const builtIn = checked.find((r) => r.verdict?.pattern === "always there");

  return (
    <Shell title="Dashboard" current="/">
      <Path />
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
              {shown.map(({ asset, cheapest, dearest, spreadPct, verdict }) => (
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
      </Card>
      <header className="section">
        <h2>Market details</h2>
        <p>Optional. How far apart tokens are across the market, and who sells them.</p>
      </header>

      <Card className="hero rise">
        <div className="heading">
          <div>
            <h2>Price gaps between issuers</h2>
            {widest && (
              <p>
                <CountUp value={widest.spreadPct} suffix="%" />
                <span className="up">
                  widest today: <a href={`/asset/${widest.asset.rwa_id}`}>{widest.asset.symbol}</a>
                </span>
              </p>
            )}
          </div>
          <p className="legend">
            <i style={{ background: "var(--lime)" }} /> {HISTORY_ROWS} widest, checked against history
            <i style={{ background: "#c4c6cc" }} /> others
          </p>
        </div>
        <Skyline
          items={rows.map((r) => ({ id: r.asset.rwa_id, label: r.asset.name, value: r.spreadPct }))}
          highlight={Math.min(HISTORY_ROWS, rows.length)}
        />
        <p className="axis-note">
          {rows.length} of the {scanned} most-traded assets, widest first. Point at a bar to see it.
        </p>
      </Card>

      <div className="trio">
        <Card title="What the gaps mean" className="rise d1">
          {patterns.map((p) => (
            <div className="stat" key={p.name} style={{ borderColor: p.color }}>
              <span>
                {p.name}
                <small>{p.note}</small>
              </span>
              <b>{p.count}</b>
            </div>
          ))}
          <Gauge
            share={o.usableShare}
            label="tokens usable"
            segments={[
              { name: "Usable", value: o.comparable, color: "#6fbf00" },
              { name: "Barely traded", value: o.thin, color: "#f2622e" },
              { name: "Wrapped or indirect", value: o.indirect, color: "#f6b933" },
              { name: "Different unit", value: o.differentUnit, color: "#8f76f0" },
            ]}
          />
          <p className="legend center">
            <i style={{ background: "#f2622e" }} /> {o.thin} barely traded
            <i style={{ background: "#f6b933" }} /> {o.indirect} wrapped
            <i style={{ background: "#8f76f0" }} /> {o.differentUnit} other unit
          </p>
        </Card>

          <Card title="Who the volume goes to" className="rise d2">
            <p className="total">{compactUsd(o.totalVolume)}</p>
            <small>traded in 24 hours</small>
            <div className="columns-chart">
              {o.issuers.slice(0, 5).map((i, n) => (
                <div key={i.issuer} title={`${i.issuer}: ${compactUsd(i.volume)}`}>
                  <span>{Math.round(i.share * 100)}%</span>
                  <i style={{ height: `${(i.share / o.issuers[0].share) * 90}px`, animationDelay: `${n * 90}ms` }} />
                  <small>{i.issuer}</small>
                </div>
              ))}
            </div>
          </Card>

          <Card title="Widest gaps, last 14 days" className="rise d3">
            <div className="tiles">
              {checked.slice(0, 6).map((r) => (
                <a className="tile" key={r.asset.rwa_id} href={`/asset/${r.asset.rwa_id}`}>
                  <span className="coin">{r.asset.symbol.slice(0, 1)}</span>
                  <span>
                    {r.asset.symbol}
                    <small>{r.asset.name}</small>
                  </span>
                  <b>{pct(r.spreadPct)}</b>
                  <Spark values={[...r.gaps, r.spreadPct]} />
                </a>
              ))}
            </div>
          </Card>
      </div>

      <EvidencePanel calls={calls} />
    </Shell>
  );
}
