import { ExternalLink } from "lucide-react";
import { CopyLink } from "../../components/copy-link.tsx";
import { Help } from "../../components/guide.tsx";
import { CountUp } from "../../components/count-up.tsx";
import { Badge, Card, Shell } from "../../components/ui/index.tsx";
import { Gauge } from "../../components/ui/charts.tsx";
import { Failure } from "../../components/ui/data.tsx";
import { parseOrder } from "../../lib/basket.ts";
import { compactUsd, money, usd } from "../../lib/format.ts";
import { buildCart } from "../../lib/report.ts";

export const dynamic = "force-dynamic";

const PALETTE = ["#6fbf00", "#8f76f0", "#f6b933", "#f2622e", "#2f7cf6"];

type Search = { buy?: string | string[]; max?: string };

export default async function List({ searchParams }: { searchParams: Promise<Search> }) {
  const { buy = [], max } = await searchParams;
  const entries = [buy].flat();
  const share = Number(max) >= 1 && Number(max) <= 100 ? Number(max) / 100 : 1;

  let cart;
  try {
    cart = await buildCart(parseOrder(entries.map((e) => e.replace(":", "="))), share);
  } catch (error) {
    return (
      <Shell title="Your list">
        <Failure error={error} />
        <p>
          <a className="btn" href="/#build">
            Start again
          </a>
        </p>
      </Shell>
    );
  }

  const spreadQuery = new URLSearchParams(entries.map((e) => ["buy", e]));
  if (share === 1) spreadQuery.set("max", "50");
  const saving = cart.totalSaving;

  return (
    <Shell title="Your list" current="/#build">
      <div className="summary rise">
        <CountUp value={cart.total} prefix="$" />
        {cart.lines.length > 0 && (
          <Badge tone={saving >= 0 ? "lime" : "amber"}>
            {saving >= 0 ? "saves" : "costs"} {money(Math.abs(saving))} against the most-traded tokens
          </Badge>
        )}
      </div>

      <Help />

      <div className="columns">
        <div>
          {cart.problems.map((p) => (
            <Card key={p.query} title={p.query} className="warn">
              <p>{p.reason}</p>
            </Card>
          ))}
          {cart.lines.map((l, n) => (
            <Card key={l.assetSymbol} className={`pick rise d${Math.min(n + 1, 4)}`}>
              <header>
                <h2>
                  {l.assetName} <small>{l.assetSymbol}</small>
                </h2>
                <strong>{money(l.amount)}</strong>
              </header>
              <p className="buy">
                Buy <b>{l.units.toFixed(4)}</b> <b className="token">{l.token.symbol}</b> from {l.token.issuer}
              </p>
              <p className={`call ${l.decision.call === "Clear pick" ? "go" : l.decision.call === "Close call" ? "even" : "stop"}`}>
                <b>{l.decision.call}.</b> {l.decision.why}
              </p>
              <dl>
                <div>
                  <dt>Price</dt>
                  <dd>{usd(l.token.price)}</dd>
                </div>
                <div>
                  <dt>24h volume</dt>
                  <dd>{compactUsd(l.token.volume24h)}</dd>
                </div>
                <div>
                  <dt>Most traded</dt>
                  <dd>{l.token === l.popular ? "this one" : `${l.popular.symbol} ${usd(l.popular.price)}`}</dd>
                </div>
                <div>
                  <dt>Next option</dt>
                  <dd>{l.runnerUp ? `${l.runnerUp.symbol} ${usd(l.runnerUp.price)}` : "none"}</dd>
                </div>
              </dl>
              <details className="compare">
                <summary>
                  Compare all {l.options.length} token{l.options.length === 1 ? "" : "s"} that can fill this order
                </summary>
                <table>
                  <thead>
                    <tr>
                      <th>Token</th>
                      <th>Issuer</th>
                      <th>Price</th>
                      <th>For your {money(l.amount)}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {l.options.map((t) => {
                      const extra = l.amount * (t.price / l.token.price - 1);
                      return (
                        <tr key={t.cryptoId} className={t === l.token ? "chosen" : ""}>
                          <td>{t.symbol}</td>
                          <td>{t.issuer}</td>
                          <td>{usd(t.price)}</td>
                          <td>{t === l.token ? "your pick" : `${money(Math.abs(extra))} ${extra >= 0 ? "dearer" : "cheaper"}`}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </details>
              <footer>
                <span>
                  {l.skipped.indirect > 0 && <Badge>{l.skipped.indirect} wrapped or indirect skipped</Badge>}
                  {l.skipped.differentUnit > 0 && <Badge>{l.skipped.differentUnit} different unit skipped</Badge>}
                  {l.skipped.thin > 0 && <Badge>{l.skipped.thin} barely traded skipped</Badge>}
                  {l.skipped.tooSmallForOrder > 0 && <Badge>{l.skipped.tooSmallForOrder} too small for your order</Badge>}
                </span>
                {l.links && (
                  <span className="links">
                    {l.links.issuerPage && (
                      <a href={l.links.issuerPage} target="_blank" rel="noreferrer">
                        Issuer site <ExternalLink className="icon" aria-hidden="true" />
                      </a>
                    )}
                    <a href={l.links.cmcPage} target="_blank" rel="noreferrer">
                      CoinMarketCap <ExternalLink className="icon" aria-hidden="true" />
                    </a>
                  </span>
                )}
              </footer>
            </Card>
          ))}
        </div>

        <div>
          {cart.issuers.length > 0 && (
            <Card title="Who you depend on" className="rise d2">
              <Gauge
                share={cart.issuers[0].share}
                label={`with ${cart.issuers[0].issuer}`}
                segments={cart.issuers.map((i, n) => ({ name: i.issuer, value: Math.round(i.amount), color: PALETTE[n % PALETTE.length] }))}
              />
              {cart.issuers.map((i) => (
                <div className="meter" key={i.issuer}>
                  <span>{i.issuer}</span>
                  <span>{Math.round(i.share * 100)}%</span>
                  <i style={{ width: `${i.share * 100}%`, background: PALETTE[cart.issuers.indexOf(i) % PALETTE.length] }} />
                </div>
              ))}
              {cart.capMissed && (
                <p className="note">The limit could not be met: one asset alone is too large, or too few issuers sell it.</p>
              )}
              <a className="btn ghost" href={`/list?${spreadQuery}`}>
                {share === 1 ? "Keep every issuer under 50%" : "Remove the issuer limit"}
              </a>
            </Card>
          )}
          {cart.lines.length > 0 && (
            <Card title="Before you buy" className="rise d3">
              <ul className="checklist">
                {[
                  "The issuer sells to people in your country",
                  "You know whether the token pays or reinvests dividends",
                  "You have checked the exchange fee and the price you actually get",
                  "The token address matches the issuer's own site",
                ].map((item) => (
                  <li key={item}>
                    <label>
                      <input type="checkbox" /> {item}
                    </label>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          <Card>
            <CopyLink />
            <a className="btn" href="/#build">
              New list
            </a>
          </Card>
        </div>
      </div>
    </Shell>
  );
}
