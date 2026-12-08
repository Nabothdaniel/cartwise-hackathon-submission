// Cartwise UI kit. Layout and type follow the project references; styles live in app/globals.css.
import type { ReactNode } from "react";
import type { Pattern } from "../../lib/parity.ts";

export const Logo = () => (
  <a href="/landing" className="logo">
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
      <rect width="22" height="22" rx="6" fill="var(--lime)" />
      <path d="M6 11.5l3.2 3.2L16 7.8" fill="none" stroke="#0b0d09" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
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
  { href: "/#build", label: "New list", d: "M4 5h2l2 11h10l2-8H7M10 20h.01M17 20h.01" },
  { href: "/landing", label: "About", d: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v6M12 7.5h.01" },
];

/** Full-page app layout: labelled icon rail (a bottom bar on phones), title row with search. */
export function Shell({ title, current, children }: { title: ReactNode; current?: string; children: ReactNode }) {
  return (
    <div className="frame">
      <aside>
        <a href="/" className="mark" aria-label="Cartwise dashboard">
          <svg width="32" height="32" viewBox="0 0 22 22" aria-hidden="true">
            <rect width="22" height="22" rx="6" fill="#111113" />
            <path d="M6 11.5l3.2 3.2L16 7.8" fill="none" stroke="var(--lime)" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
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
          token is sold in every country. Not financial advice.
        </footer>
      </div>
    </div>
  );
}
