import { scan } from "../lib/report.ts";
import { compactUsd, pct, usd } from "../lib/format.ts";
import { EvidencePanel, Failure } from "./ui.tsx";

export const dynamic = "force-dynamic";

const TYPES = ["stock", "etf", "commodity", "government_security"];

export default async function Scanner({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams;
  let result;
  try {
    result = await scan();
  } catch (error) {
    return <Failure error={error} />;
  }
  const { rows, scanned, calls } = result;
  const shown = type ? rows.filter((r) => r.asset.asset_type === type) : rows;

  return (
    <>
      <h1>Where do issuers disagree?</h1>
      <p>
        {rows.length} of {scanned} most-traded tokenised assets have two or more liquid tokens to compare.
      </p>
      <nav>
        <a href="/" className={type ? "" : "on"}>All</a>
        {TYPES.filter((t) => rows.some((r) => r.asset.asset_type === t)).map((t) => (
          <a key={t} href={`/?type=${t}`} className={t === type ? "on" : ""}>
            {t.replace("_", " ")}
          </a>
        ))}
      </nav>
      <table>
        <thead>
          <tr>
            <th>Asset</th>
            <th>Type</th>
            <th>Cheapest</th>
            <th>Dearest</th>
            <th>Gap</th>
            <th>24h volume</th>
          </tr>
        </thead>
        <tbody>
          {shown.map(({ asset, cheapest, dearest, spreadPct }) => (
            <tr key={asset.rwa_id}>
              <td>
                <a href={`/asset/${asset.rwa_id}`}>{asset.name}</a> <small>{asset.symbol}</small>
              </td>
              <td>{asset.asset_type.replace("_", " ")}</td>
              <td>
                {usd(cheapest.price)} <small>{cheapest.symbol} · {cheapest.issuer}</small>
              </td>
              <td>
                {usd(dearest.price)} <small>{dearest.symbol} · {dearest.issuer}</small>
              </td>
              <td className="gap">{pct(spreadPct)}</td>
              <td>{compactUsd(asset.tokenized_volume_24h ?? 0)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <EvidencePanel calls={calls} />
    </>
  );
}
