import { CountUp } from "../../components/count-up.tsx";
import { Card, Shell } from "../../components/ui/index.tsx";
import { Gauge, Skyline, Spark } from "../../components/ui/charts.tsx";
import { EvidencePanel, Failure } from "../../components/ui/data.tsx";
import { compactUsd, pct } from "../../lib/format.ts";
import { overview } from "../../lib/insights.ts";
import { HISTORY_ROWS, scan } from "../../lib/report.ts";

export const dynamic = "force-dynamic";

export default async function Analytics() {
  let result;
  try {
    result = await scan();
  } catch (error) {
    return (
      <Shell title="Analytics" current="/analytics">
        <Failure error={error} />
      </Shell>
    );
  }
  const { rows, assets, scanned, calls } = result;
  const o = overview(assets);
  const checked = rows.slice(0, HISTORY_ROWS);
  const patterns = [
    { name: "Wider than usual", note: "Today stands out from the last 14 days", color: "#6fbf00" },
    { name: "Always there", note: "One token is nearly always dearer", color: "#f6b933" },
    { name: "Ordinary", note: "Nothing special about today", color: "#8f76f0" },
  ].map((p) => ({ ...p, count: checked.filter((r) => r.verdict?.pattern === p.name.toLowerCase()).length }));
  const widest = rows[0];

  return (
    <Shell title="Analytics" current="/analytics">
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
