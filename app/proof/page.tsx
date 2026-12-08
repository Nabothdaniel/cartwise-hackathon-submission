import { ExternalLink } from "lucide-react";
import { Card, Shell } from "../../components/ui/index.tsx";
import { EvidencePanel, Failure } from "../../components/ui/data.tsx";
import { buildCart, scan } from "../../lib/report.ts";

export const dynamic = "force-dynamic";
export const metadata = { title: "Cartwise: how it uses the CoinMarketCap API" };

const SOURCE = "https://github.com/Nabothdaniel/cartwise-hackathon-submission/blob/main/lib/cmc.ts";

export default async function Proof() {
  let calls;
  try {
    // The same calls the app makes: the market scan, then a one-line shopping list.
    const [market, cart] = await Promise.all([scan(), buildCart([{ query: "AAPL", amount: 100 }])]);
    calls = [...new Map([...market.calls, ...cart.calls].map((c) => [c.request, c])).values()];
  } catch (error) {
    return (
      <Shell title="API proof">
        <Failure error={error} />
      </Shell>
    );
  }

  return (
    <Shell title="How Cartwise uses the CoinMarketCap API">
      <Card>
        <p>
          Every price in Cartwise comes from these requests. Open one to see the full address and the start of the real
          response. The API key is sent from the server and never reaches your browser.{" "}
          <a href={SOURCE} target="_blank" rel="noreferrer">
            <u>Read the code</u> <ExternalLink className="icon" aria-hidden="true" />
          </a>
        </p>
      </Card>
      <EvidencePanel calls={calls} />
    </Shell>
  );
}
