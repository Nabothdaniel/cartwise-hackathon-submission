"use client";

import { useEffect, useRef } from "react";

/** Counts the figure up on arrival. The server renders the final value, so it reads right without JS. */
export function CountUp({ value, prefix = "", suffix = "", decimals = 2 }: { value: number; prefix?: string; suffix?: string; decimals?: number }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const start = performance.now();
    const draw = (now: number) => {
      const t = Math.min((now - start) / 900, 1);
      write(el, value * (1 - (1 - t) ** 3));
      if (t < 1) frame = requestAnimationFrame(draw);
    };
    const write = (target: HTMLSpanElement, n: number) => {
      const [whole, cents] = n
        .toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
        .split(".");
      target.firstChild!.textContent = prefix + whole;
      target.lastChild!.textContent = (cents ? `.${cents}` : "") + suffix;
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      write(el, value);
    };
  }, [value, prefix, suffix, decimals]);

  const [whole, cents] = value
    .toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
    .split(".");
  return (
    <span className="big" ref={ref}>
      <span>{prefix + whole}</span>
      <span>{(cents ? `.${cents}` : "") + suffix}</span>
    </span>
  );
}
