import { Mona_Sans, Outfit, Urbanist } from "next/font/google";
import "./globals.css";
import { usingSaved } from "../lib/cmc.ts";

const body = Outfit({ subsets: ["latin"], variable: "--font-body" });
const app = Urbanist({ subsets: ["latin"], variable: "--font-app" });
const display = Mona_Sans({ subsets: ["latin"], variable: "--font-display", axes: ["wdth"] });

export const metadata = {
  title: "Cartwise: pick the right token before you buy",
  description: "Which tokenised stock or gold token should you buy? Answered with the CoinMarketCap API.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${body.variable} ${app.variable} ${display.variable}`}>
      <body>
        {usingSaved && <p className="saved">Development mode: showing saved responses, not live prices.</p>}
        {children}
      </body>
    </html>
  );
}
