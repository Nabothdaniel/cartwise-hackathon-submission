import { notFound } from "next/navigation";
import { assetReport } from "../../../lib/report.ts";
import type { Token } from "../../../lib/parity.ts";
import { compactUsd, pct, usd } from "../../../lib/format.ts";
import { EvidencePanel, Failure } from "../../ui.tsx";

export const dynamic = "force-dynamic";

export default async function Asset({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  let report;
  try {
    report = await assetReport(id);
  } catch (error) {
    return <Failure error={error} />;
  }
  if (!report) notFound();
  const { asset, comparison: c, pairs, pairsError, calls } = report;

  const rows: [Token, string][] = [
    ...c.comparable.map((t): [Token, string] => [t, "comparable"]),
    ...c.differentUnit.map((t): [Token, string] => [t, "different unit?"]),
    ...c.thin.map((t): [Token, string] => [t, "too thin"]),
    ...c.indirect.map((t): [Token, string] => [t, "wrapped or indirect"]),
  ];

  return (
    <>
      <h1>
        {asset.name} <small>{asset.symbol}</small>
      </h1>
      <p className="verdict">
        {c.cheapest && c.spreadPct !== null
          ? `Lowest-priced liquid token: ${c.cheapest.symbol} from ${c.cheapest.issuer} at ${usd(c.cheapest.price)}. The dearest, ${c.dearest!.symbol} from ${c.dearest!.issuer}, costs ${pct(c.spreadPct)} more: ${usd((1000 * c.spreadPct) / 100)} on every $1,000.`
          : "Fewer than two liquid, comparable tokens, so there is no gap to report."}
      </p>

      <p>
        <small>
          A gap is not always a saving. Some issuers reinvest dividends into the token, so one token can stand for more
          than one share. Check the issuer&apos;s terms before buying.
        </small>
      </p>

      <h2>Tokens by issuer</h2>
      <table>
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
              <td>{t.symbol}</td>
              <td>{t.issuer}</td>
              <td>{usd(t.price)}</td>
              <td>{compactUsd(t.volume24h)}</td>
              <td>{status}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Where it trades</h2>
      {pairsError ? (
        <p>Exchange listings are unavailable: {pairsError}</p>
      ) : (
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
      )}
      <EvidencePanel calls={calls} />
    </>
  );
}
