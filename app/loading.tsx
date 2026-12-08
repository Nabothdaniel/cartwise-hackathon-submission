import { Shell } from "../components/ui/index.tsx";

export default function Loading() {
  return (
    <Shell title="Loading">
      <div className="card skeleton tall">Reading prices from every issuer…</div>
      <div className="card skeleton" />
    </Shell>
  );
}
