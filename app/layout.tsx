import "./globals.css";
import { usingSaved } from "../lib/cmc.ts";

export const metadata = {
  title: "Cartwise: pick the right token before you buy",
  description: "Compare tokenised stocks, gold and treasuries across issuers using the CoinMarketCap API.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header>
          <a href="/">Cartwise</a>
          <span>Pick the right token before you buy. Data from the CoinMarketCap API.</span>
        </header>
        <main>
          {usingSaved && <p className="error">Development mode: showing saved responses, not live prices.</p>}
          {children}
        </main>
        <footer>
          Price gaps are between tokens, not against the off-chain market. Fees, slippage and redemption terms differ by
          issuer. Not financial advice.
        </footer>
      </body>
    </html>
  );
}
