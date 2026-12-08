// Cartwise UI kit. Layout and type follow the project references; styles live in app/globals.css.
import { ChartColumn, Info, LayoutDashboard, ShoppingCart } from "lucide-react";
import type { ReactNode } from "react";
import type { Pattern } from "../../lib/parity.ts";

// The transparent logo is for dark pages; light pages use the version on a dark tile.
export const Logo = () => (
  <a href="/landing" className="logo">
    <img src="/logo.png" alt="" width="40" height="39" />
    Cartwise
  </a>
);

export const Card = ({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) => (
  <section className={`card ${className}`}>
    {title && <h2>{title}</h2>}
    {children}
  </section>
);

export const Badge = ({ tone = "plain", children }: { tone?: "plain" | "lime" | "amber" | "red"; children: ReactNode }) => (
  <span className={`badge ${tone}`}>{children}</span>
);

const TONES: Record<Pattern, "plain" | "lime" | "amber"> = {
  "wider than usual": "lime",
  "always there": "amber",
  ordinary: "plain",
  "not enough history": "plain",
};

export const PatternBadge = ({ pattern }: { pattern: Pattern }) => <Badge tone={TONES[pattern]}>{pattern}</Badge>;

const NAV = [
  { href: "/", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/analytics", label: "Analytics", Icon: ChartColumn },
  { href: "/#build", label: "New list", Icon: ShoppingCart },
  { href: "/landing", label: "About", Icon: Info },
];

/** Full-page app layout: labelled icon rail (a bottom bar on phones), title row with search. */
export function Shell({ title, current, children }: { title: ReactNode; current?: string; children: ReactNode }) {
  return (
    <div className="frame">
      <aside>
        <a href="/" className="mark" aria-label="Cartwise dashboard">
          <img src="/mark.png" alt="" width="52" height="52" />
        </a>
        <nav>
          {NAV.map((n) => (
            <a key={n.href} href={n.href} className={n.href === current ? "on" : ""}>
              <n.Icon size={20} strokeWidth={1.8} aria-hidden="true" />
              <span>{n.label}</span>
            </a>
          ))}
        </nav>
      </aside>
      <div className="page">
        <header className="top">
          <h1>{title}</h1>
          <form action="/" role="search">
            <input type="search" name="q" placeholder="Search an asset, e.g. Tesla" aria-label="Search assets" />
          </form>
        </header>
        <main>{children}</main>
        <footer className="legal">
          Prices come from the CoinMarketCap API. Fees, slippage and redemption terms differ by issuer, and not every
          token is sold in every country. Not financial advice. <a href="/proof">How we use the API</a>
        </footer>
      </div>
    </div>
  );
}
