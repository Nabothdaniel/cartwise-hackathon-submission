// Usage: npm run cart -- AAPL=400 NVDA=300 GOLD=300 [--spread=50]
const { parseOrder } = await import("../lib/basket.ts");
const { buildCart } = await import("../lib/report.ts");

const args = process.argv.slice(2);
const spread = args.find((a) => a.startsWith("--spread="));
const money = (n) => `$${n.toFixed(2)}`;

try {
  const share = spread ? Number(spread.split("=")[1]) / 100 : 1;
  if (!(share > 0 && share <= 1)) throw new Error("--spread takes a percentage from 1 to 100.");
  const cart = await buildCart(parseOrder(args.filter((a) => !a.startsWith("--"))), share);

  for (const l of cart.lines) {
    console.log(`\n${l.assetName} (${l.assetSymbol}), ${money(l.amount)}`);
    console.log(`  Buy ${l.units.toFixed(4)} ${l.token.symbol} from ${l.token.issuer} at ${money(l.token.price)}`);
    console.log(
      l.token === l.popular
        ? "  This is also the most-traded token."
        : `  Most-traded is ${l.popular.symbol} at ${money(l.popular.price)}. This pick ${l.savingVsPopular < 0 ? "costs" : "saves"} ${money(Math.abs(l.savingVsPopular))}`,
    );
    const { thin, differentUnit, indirect, tooSmallForOrder } = l.skipped;
    console.log(`  Skipped: ${thin} barely traded, ${differentUnit} different unit, ${indirect} wrapped or indirect, ${tooSmallForOrder} too small for this order`);
    for (const note of l.notes) console.log(`  ! ${note}`);
    if (l.links) console.log(`  ${l.links.issuerPage ?? l.links.cmcPage}`);
  }
  for (const p of cart.problems) console.log(`\n${p.query}: ${p.reason}`);

  if (cart.lines.length) {
    console.log(`\nAgainst buying the most-traded tokens, this list ${cart.totalSaving < 0 ? "costs" : "saves"} ${money(Math.abs(cart.totalSaving))} on ${money(cart.total)} (fees not included)`);
    console.log("Issuers: " + cart.issuers.map((i) => `${i.issuer} ${(i.share * 100).toFixed(0)}%`).join(", "));
    if (cart.capMissed) console.log("! The issuer limit could not be met with these assets.");
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
