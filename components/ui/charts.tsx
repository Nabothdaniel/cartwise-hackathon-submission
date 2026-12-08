// Server-rendered SVG charts. Entrance motion is CSS only (see globals.css).
import type { CSSProperties } from "react";

const delay = (i: number, step = 18): CSSProperties => ({ animationDelay: `${i * step}ms` });
const path = (points: [number, number][]) =>
  points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");

/** Every asset's gap as one bar, widest first; the history-checked ones are highlighted. */
export function Skyline({ items, highlight }: { items: { id: number; label: string; value: number }[]; highlight: number }) {
  const W = 900, H = 190;
  const step = W / Math.max(items.length, 1);
  // Square root keeps the small gaps visible beside the large ones.
  const max = Math.sqrt(Math.max(...items.map((i) => i.value), 0.1));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="skyline" role="img" aria-label="Price gap for each asset">
      <rect x="0" y="0" width={highlight * step} height={H} className="zone" />
      {items.map((item, i) => {
        const h = Math.max((Math.sqrt(item.value) / max) * (H - 14), 3);
        return (
          <a key={item.id} href={`/asset/${item.id}`}>
            <rect x={i * step} y="0" width={step} height={H} className="hit" />
            <line x1={i * step + step / 2} x2={i * step + step / 2} y1={Math.max(H - h - 34, 4)} y2={H} className="hair" />
            <rect
              x={i * step + 1.5}
              y={H - h}
              width={step - 3}
              height={h}
              rx="2"
              className={i < highlight ? "bar hot" : "bar"}
              style={delay(i)}
            />
            <title>{`${item.label}: ${item.value.toFixed(2)}%`}</title>
          </a>
        );
      })}
    </svg>
  );
}

/** Ring gauge: coloured outer segments and a hatched inner arc. */
export function Gauge({ share, label, segments }: { share: number; label: string; segments: { value: number; color: string; name: string }[] }) {
  const total = segments.reduce((a, s) => a + s.value, 0) || 1;
  let start = 0;
  return (
    <div className="gauge">
      <svg viewBox="0 0 200 200" role="img" aria-label={`${Math.round(share * 100)}% ${label}`}>
        <defs>
          <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" fill="#a8e84a" />
            <rect width="3" height="6" fill="#6fbf00" />
          </pattern>
        </defs>
        {segments.map((s) => {
          const length = (s.value / total) * 100;
          const offset = start;
          start += length;
          return (
            <circle key={s.name} cx="100" cy="100" r="94" pathLength="100" className="seg-arc" stroke={s.color}
              strokeDasharray={`${Math.max(length - 1.5, 0.5)} 100`} strokeDashoffset={-offset} transform="rotate(-90 100 100)">
              <title>{`${s.name}: ${s.value}`}</title>
            </circle>
          );
        })}
        <circle cx="100" cy="100" r="74" fill="none" stroke="#eeeef0" strokeWidth="22" />
        <circle cx="100" cy="100" r="74" pathLength="100" className="sweep" stroke="url(#hatch)"
          style={{ "--to": share * 100 } as CSSProperties} transform="rotate(-90 100 100)" />
      </svg>
      <div>
        <b>{(share * 100).toFixed(1)}%</b>
        <span>{label}</span>
      </div>
    </div>
  );
}

export function Spark({ values }: { values: number[] }) {
  if (values.length < 2) return <svg className="spark" />;
  const min = Math.min(...values), range = Math.max(...values) - min || 1;
  const points = values.map((v, i): [number, number] => [(i / (values.length - 1)) * 120, 34 - ((v - min) / range) * 30]);
  return (
    <svg className="spark" viewBox="0 0 120 38" preserveAspectRatio="none" aria-hidden="true">
      <path d={path(points)} pathLength="1" className="draw" />
    </svg>
  );
}

/** Two token prices over time with volume bars, after the chart reference. */
export function PriceChart({ days, cheap, dear, volume, names }: { days: string[]; cheap: number[]; dear: number[]; volume: number[]; names: [string, string] }) {
  const W = 940, H = 300, right = 880;
  const all = [...cheap, ...dear];
  const pad = (Math.max(...all) - Math.min(...all)) * 0.15 || 1;
  const lo = Math.min(...all) - pad, hi = Math.max(...all) + pad;
  const x = (i: number) => (i / Math.max(days.length - 1, 1)) * (right - 90);
  const y = (v: number) => 16 + ((hi - v) / (hi - lo)) * (H - 90);
  const line = (vs: number[]) => path(vs.map((v, i) => [x(i), y(v)]));
  const last = cheap.length - 1;
  const maxVolume = Math.max(...volume, 1);
  const dollars = (v: number) => `$${v.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="pricechart" role="img" aria-label={`Daily prices of ${names[0]} and ${names[1]}`}>
      <defs>
        <pattern id="stripes" width="5" height="5" patternUnits="userSpaceOnUse">
          <rect width="2" height="5" fill="#8fe312" opacity="0.22" />
        </pattern>
      </defs>
      {[0, 1, 2, 3, 4].map((i) => {
        const v = hi - ((hi - lo) * i) / 4;
        return (
          <g key={i}>
            <line x1="0" x2={right} y1={y(v)} y2={y(v)} className="grid" />
            <text x={right + 8} y={y(v) + 3}>{v.toFixed(2)}</text>
          </g>
        );
      })}
      <path d={`${line(cheap)}L${x(last)} ${H - 28}L0 ${H - 28}Z`} fill="url(#stripes)" className="fade" />
      {volume.map((v, i) => {
        const h = (v / maxVolume) * 44 + 3;
        return <rect key={i} x={x(i) - 8} y={H - 28 - h} width="16" height={h} className="vol" style={delay(i, 40)} />;
      })}
      <path d={line(dear)} pathLength="1" className="draw dear" />
      <path d={line(cheap)} pathLength="1" className="draw cheap" />
      <g className="fade">
        <line x1="0" x2={right - 60} y1={y(cheap[last])} y2={y(cheap[last])} className="level" />
        <line x1={x(last)} x2={x(last)} y1={y(cheap[last])} y2={H - 28} stroke="#111" strokeWidth="3" />
        <rect x={x(last) - 7} y={y(cheap[last]) - 7} width="14" height="14" fill="#111" transform={`rotate(45 ${x(last)} ${y(cheap[last])})`} />
        <rect x={right - 82} y={y(cheap[last]) - 13} width="82" height="26" rx="13" fill="#111" />
        <circle cx={right - 70} cy={y(cheap[last])} r="3" fill="#8fe312" />
        <text x={right - 62} y={y(cheap[last]) + 4} className="tag">{dollars(cheap[last])}</text>
      </g>
      {days.map((d, i) =>
        i % 2 === 0 ? (
          <text key={d} x={x(i)} y={H - 8} textAnchor={i === 0 ? "start" : "middle"}>
            {new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })}
          </text>
        ) : null,
      )}
    </svg>
  );
}

/** One block per day, coloured by how that day's gap compared with the usual one. */
export function HeatStrip({ gaps, usual }: { gaps: number[]; usual: number }) {
  return (
    <div className="heat">
      {gaps.map((g, i) => {
        const diff = g - usual;
        const tone = diff > 0.25 ? "up" : diff < -0.25 ? "down" : "flat";
        return <i key={i} className={tone} style={delay(i, 45)} title={`${g.toFixed(2)}%`} />;
      })}
    </div>
  );
}
