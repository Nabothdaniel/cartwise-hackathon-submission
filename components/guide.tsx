// The path from "I want this" to a safe purchase, in plain words.

const STEPS = [
  ["Say what you want", "For example Apple $400 and gold $300."],
  ["Read the verdict", "Each pick is marked Clear pick, Close call or Check first."],
  ["Tick the checks", "Your country, dividends, fees and the token address."],
  ["Buy it yourself", "On the issuer's site or your exchange. Cartwise never touches your money."],
];

export const VERDICTS = [
  ["go", "Clear pick", "Cheaper by a margin worth having. Go on to your checks."],
  ["even", "Close call", "The top tokens cost about the same. Take the one you can actually buy."],
  ["stop", "Check first", "Read the reason before you spend anything."],
];

const WORDS = [
  ["Token", "A digital version of a stock or gold that you buy with crypto."],
  ["Issuer", "The company that creates the token and holds what is behind it."],
  ["Wrapped", "A copy of another token, made for crypto apps. We skip these."],
  ["Gap", "How much more the dearest token costs than the cheapest."],
];

export function Path() {
  return (
    <ol className="path">
      {STEPS.map(([title, text]) => (
        <li key={title}>
          <b>{title}</b>
          <span>{text}</span>
        </li>
      ))}
    </ol>
  );
}

export function Help() {
  return (
    <details className="help">
      <summary>What do the verdicts and words mean?</summary>
      <dl>
        {VERDICTS.map(([tone, name, text]) => (
          <div key={name} className={`call ${tone}`}>
            <dt>{name}</dt>
            <dd>{text}</dd>
          </div>
        ))}
        {WORDS.map(([word, text]) => (
          <div key={word}>
            <dt>{word}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
