// Runs the whole data and decision logic and prints the result, with no UI involved.
const { scan, assetReport, HISTORY_ROWS } = await import("../lib/report.ts");

const { rows, scanned } = await scan();
console.log(`${rows.length} of ${scanned} assets have a comparable gap\n`);
for (const r of rows.slice(0, HISTORY_ROWS)) {
  const v = r.verdict;
  console.log(
    r.asset.symbol.padEnd(7),
    `${r.cheapest.symbol} -> ${r.dearest.symbol}`.padEnd(20),
    `now ${r.spreadPct.toFixed(2)}%`.padEnd(11),
    v ? `usual ${v.usualPct?.toFixed(2) ?? "?"}% over ${v.days}d: ${v.pattern}` : "history unavailable",
  );
}

const first = await assetReport(rows[0].asset.rwa_id);
console.log(`\n${first.asset.symbol}: ${first.comparison.comparable.length} comparable, ` +
  `${first.comparison.thin.length} thin, ${first.comparison.differentUnit.length} other unit, ${first.comparison.indirect.length} indirect`);
console.log(first.pairsError ? `pairs: ${first.pairsError}` : `pairs: ${first.pairs.length} listings`);
