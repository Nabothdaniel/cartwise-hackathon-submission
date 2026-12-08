import type { Evidence } from "../../lib/cmc.ts";

export function EvidencePanel({ calls }: { calls: Evidence[] }) {
  return (
    <section className="card evidence">
      <h2>API calls behind this page</h2>
      {calls.map((c) => (
        <details key={c.request}>
          <summary>
            <code>{c.request.split("?")[0]}</code> · HTTP {c.status}
          </summary>
          <p>
            <code>{c.request}</code>
          </p>
          <pre>{c.response}</pre>
        </details>
      ))}
    </section>
  );
}

export function Failure({ error }: { error: unknown }) {
  return <p className="card error">Could not load data. {error instanceof Error ? error.message : String(error)}</p>;
}
