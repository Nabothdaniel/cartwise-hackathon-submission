// Cartwise UI kit. Layout and type follow the project references; styles live in app/globals.css.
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
  { href: "/", label: "Dashboard", d: "M12 3a9 9 0 1 0 9 9h-9zM15 3.5V9h5.5" },
  { href: "/analytics", label: "Analytics", d: "M4 19V9m5 10V5m6 14v-7m5 7V8" },
  { href: "/#build", label: "New list", d: "M4 5h2l2 11h10l2-8H7M10 20h.01M17 20h.01" },
  { href: "/landing", label: "About", d: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v6M12 7.5h.01" },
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
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d={n.d} />
              </svg>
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
