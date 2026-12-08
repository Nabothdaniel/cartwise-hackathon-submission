import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { CountUp } from "../../../components/count-up.tsx";
import { Card, PatternBadge, Shell } from "../../../components/ui/index.tsx";
import { HeatStrip, PriceChart } from "../../../components/ui/charts.tsx";
import { Failure } from "../../../components/ui/data.tsx";
import type { Token } from "../../../lib/parity.ts";
import { compactUsd, money, pct, usd } from "../../../lib/format.ts";
import { assetReport } from "../../../lib/report.ts";

export const dynamic = "force-dynamic";

export default async function Asset({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  let report;
  try {
    report = await assetReport(id);
  } catch (error) {
    return (
      <Shell title="Asset">
        <Failure error={error} />
      </Shell>
    );
  }
  if (!report) notFound();
  const { asset, comparison: c, verdict, gaps, prices, pairs, pairsError } = report;

  const rows: [Token, string][] = [
    ...c.comparable.map((t): [Token, string] => [t, "comparable"]),
    ...c.differentUnit.map((t): [Token, string] => [t, "different unit?"]),
    ...c.thin.map((t): [Token, string] => [t, "too thin"]),
    ...c.indirect.map((t): [Token, string] => [t, "wrapped or indirect"]),
  ];
  const volume = c.comparable.reduce((a, t) => a + t.volume24h, 0) || 1;

  return (
    <Shell
      title={
        <>
          {asset.name} <small>{asset.symbol}</small>
        </>
      }
    >
      <p className="actions rise">
        <a href="/">
          <ArrowLeft className="icon" aria-hidden="true" /> Dashboard
        </a>
        <a className="btn inline" href={`/?add=${encodeURIComponent(asset.symbol)}#build`}>
          Add {asset.symbol} to a list
        </a>
      </p>

      <section className="market rise">
        <div className="figure">
          {c.cheapest ? (
            <>
              <CountUp value={c.cheapest.price} prefix="$" />
              <div>
                {verdict && <PatternBadge pattern={verdict.pattern} />}
                <p>
                  {c.cheapest.symbol} <small>lowest-priced liquid token, from {c.cheapest.issuer}</small>
                </p>
              </div>
            </>
          ) : (
            <p>No token trades enough to trust its price.</p>
          )}
        </div>
        {c.spreadPct !== null && (
          <p className="verdict-line">
            {c.dearest!.symbol} from {c.dearest!.issuer} costs <b>{pct(c.spreadPct)}</b> more,{" "}
            {money((1000 * c.spreadPct) / 100)} on every $1,000. A gap is not always a saving: some issuers fold
            dividends into the token.
          </p>
        )}
        {prices && prices.days.length > 1 ? (
          <>
            <p className="legend">
              <i style={{ background: "var(--lime)" }} /> {c.cheapest!.symbol}
              <i style={{ background: "#333" }} /> {c.dearest!.symbol}
              <i style={{ background: "#d3d4d8" }} /> {c.cheapest!.symbol} daily volume
            </p>
            <div className="chart-scroll">
              <PriceChart {...prices} names={[c.cheapest!.symbol, c.dearest!.symbol]} />
            </div>
          </>
        ) : (
          <p className="axis-note">No price history for this pair, so there is no chart.</p>
        )}
        <div className="panels">
          <div className="dark">
            <h2>Daily gap</h2>
            {verdict && verdict.usualPct !== null ? (
              <>
                <p className="legend">
                  <i style={{ background: "#e2352b" }} /> wider than usual
                  <i style={{ background: "#6fc410" }} /> narrower
                  <i style={{ background: "#e0b020" }} /> typical
                </p>
                <HeatStrip gaps={gaps} usual={verdict.usualPct} />
                <p className="axis-note">
                  Usually {pct(verdict.usualPct)} over {verdict.days} days.
                </p>
              </>
            ) : (
              <p className="axis-note">Not enough history to say what is usual.</p>
            )}
          </div>
          <div className="light">
            <h2>Share of volume</h2>
            <div className="shares">
              {c.comparable.slice(0, 4).map((t) => (
                <div key={t.cryptoId} style={{ flexGrow: Math.max(t.volume24h / volume, 0.16) }}>
                  <small>{t.symbol}</small>
                  <b>{Math.round((t.volume24h / volume) * 100)}%</b>
                  <i />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <Card title="Tokens by issuer" className="rise d2">
        <table className="stack">
          <thead>
            <tr>
              <th>Token</th>
              <th>Issuer</th>
              <th>Price</th>
              <th>24h volume</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([t, status]) => (
              <tr key={t.cryptoId} className={status === "comparable" ? "" : "muted"}>
                <td data-label="Token">{t.symbol}</td>
                <td data-label="Issuer">{t.issuer}</td>
                <td data-label="Price">{usd(t.price)}</td>
                <td data-label="24h volume">{compactUsd(t.volume24h)}</td>
                <td data-label="Status">{status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {/* Listings need a paid CMC plan; say nothing rather than show an error. */}
      {!pairsError && (
        <Card title="Where it trades">
          <table>
            <thead>
              <tr>
                <th>Exchange</th>
                <th>Pair</th>
                <th>Price</th>
                <th>24h volume</th>
              </tr>
            </thead>
            <tbody>
              {pairs.map((p, i) => (
                <tr key={i}>
                  <td>{p.exchange?.name}</td>
                  <td>{p.market_pair}</td>
                  <td>{p.quotes?.[0]?.price ? usd(p.quotes[0].price) : "n/a"}</td>
                  <td>{compactUsd(p.quotes?.[0]?.volume_24h ?? 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </Shell>
  );
}
