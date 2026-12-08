"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

const SUGGESTIONS = ["AAPL", "NVDA", "TSLA", "MSFT", "SPY", "QQQ", "GOLD", "GLD", "TSM", "KO"];
const EXAMPLE = [
  { asset: "AAPL", amount: "400" },
  { asset: "NVDA", amount: "300" },
  { asset: "GOLD", amount: "300" },
];

export function Builder({ add }: { add?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [rows, setRows] = useState(add ? [{ asset: add, amount: "500" }] : EXAMPLE);
  const [spread, setSpread] = useState(false);

  const set = (i: number, patch: Partial<(typeof rows)[number]>) =>
    setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const total = rows.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const query = new URLSearchParams();
    for (const r of rows) query.append("buy", `${r.asset.trim()}:${r.amount}`);
    if (spread) query.set("max", "50");
    start(() => router.push(`/list?${query}`));
  }

  return (
    <form className="builder" id="build" onSubmit={submit}>
      <p className="label">What do you want to buy?</p>
      {rows.map((row, i) => (
        <div className="line" key={i}>
          <input
            list="assets"
            value={row.asset}
            onChange={(e) => set(i, { asset: e.target.value })}
            placeholder="Ticker, e.g. AAPL"
            aria-label="Asset"
            required
          />
          <span className="money">
            $
            <input
              type="number"
              min="1"
              step="any"
              value={row.amount}
              onChange={(e) => set(i, { amount: e.target.value })}
              aria-label="Amount in dollars"
              required
            />
          </span>
          <button
            type="button"
            className="x"
            aria-label="Remove"
            disabled={rows.length === 1}
            onClick={() => setRows(rows.filter((_, j) => j !== i))}
          >
            <X size={17} aria-hidden="true" />
          </button>
        </div>
      ))}
      <datalist id="assets">
        {SUGGESTIONS.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
      <div className="options">
        <button type="button" className="link" disabled={rows.length >= 12} onClick={() => setRows([...rows, { asset: "", amount: "100" }])}>
          + Add an asset
        </button>
        <label>
          <input type="checkbox" checked={spread} onChange={(e) => setSpread(e.target.checked)} /> No issuer above 50%
        </label>
      </div>
      <button className="btn" disabled={pending}>
        {pending ? "Checking prices…" : `Build my list · $${total.toLocaleString("en-US")}`}
      </button>
    </form>
  );
}
