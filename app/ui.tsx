import type { Evidence } from "../lib/cmc.ts";

export function EvidencePanel({ calls }: { calls: Evidence[] }) {
  return (
    <section>
      <h2>API calls behind this page</h2>
      {calls.map((c) => (
        <details key={c.request}>
          <summary>
            <code>{c.request}</code> · HTTP {c.status}
          </summary>
          <pre>{c.response}</pre>
        </details>
      ))}
    </section>
  );
}

export function Failure({ error }: { error: unknown }) {
  return <p className="error">Could not load data. {error instanceof Error ? error.message : String(error)}</p>;
}
