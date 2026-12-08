import { Builder } from "../../components/builder.tsx";
import { Logo } from "../../components/ui/index.tsx";

const row = (name: string, note: string, off = false) => (
  <p className={off ? "mini off" : "mini"}>
    <span>{name}</span>
    <small>{note}</small>
  </p>
);

// Small illustrations of what gets checked, not live quotes.
const CHECKS = [
  {
    title: "Wrapped copies",
    text: "Copies, bridged and pre-IPO products are set aside.",
    art: (
      <>
        {row("AAPLx", "plain token")}
        {row("WAAPLx", "wrapped copy", true)}
      </>
    ),
  },
  {
    title: "Different units",
    text: "A cheaper-looking token may just be less gold.",
    art: (
      <>
        {row("1 ounce", "about $3,700")}
        {row("1 gram", "about $120", true)}
      </>
    ),
  },
  {
    title: "Thin markets",
    text: "A price nobody trades at is ignored.",
    art: (
      <div className="mini-bars">
        {[70, 92, 58, 80, 8, 66, 5].map((h, i) => (
          <i key={i} className={h < 20 ? "off" : ""} style={{ height: `${h}%`, animationDelay: `${i * 80}ms` }} />
        ))}
      </div>
    ),
  },
  {
    title: "Issuer risk",
    text: "See how much depends on one company, and cap it.",
    art: (
      <div className="mini-split">
        <i style={{ flex: 5 }} />
        <i style={{ flex: 3 }} />
        <i style={{ flex: 2 }} />
      </div>
    ),
  },
];

export default function Home() {
  return (
    <div className="landing">
      <div className="beams" aria-hidden="true">
        {Array.from({ length: 8 }, (_, i) => (
          <i key={i} style={{ animationDelay: `${i * -0.9}s` }} />
        ))}
      </div>
      <header>
        <Logo />
        <a href="/">Dashboard</a>
        <a href="https://github.com/Nabothdaniel/cartwise-hackathon-submission">GitHub</a>
      </header>
      <p className="pill">Tokenised stocks and gold · CoinMarketCap API</p>
      <h1>
        Pick the right token
        <br />
        before you buy
      </h1>
      <p className="sub">One stock can have eight tokens from different issuers. Say what you want, and see which to buy.</p>
      <Builder />
      <div className="checks">
        {CHECKS.map((c) => (
          <section key={c.title}>
            <h2>{c.title}</h2>
            <div className="art">{c.art}</div>
            <p>{c.text}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
