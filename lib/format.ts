export const usd = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: n < 10 ? 4 : 2 });

export const compactUsd = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 });

export const pct = (n: number | null) => (n === null ? "n/a" : `${n.toFixed(2)}%`);

/** A sum of money, as opposed to a token price: always cents. */
export const money = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });
