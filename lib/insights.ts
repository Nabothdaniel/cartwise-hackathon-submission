// Market-wide figures for the overview, from the quotes already fetched. Pure: no I/O.
import { toTokens, type RawAsset } from "./cmc.ts";
import { compare } from "./parity.ts";

export function overview(assets: RawAsset[]) {
  const count = { comparable: 0, thin: 0, indirect: 0, differentUnit: 0 };
  const volume = new Map<string, number>();
  for (const asset of assets) {
    const tokens = toTokens(asset);
    const c = compare(tokens);
    count.comparable += c.comparable.length;
    count.thin += c.thin.length;
    count.indirect += c.indirect.length;
    count.differentUnit += c.differentUnit.length;
    for (const t of tokens) volume.set(t.issuer, (volume.get(t.issuer) ?? 0) + t.volume24h);
  }
  const listed = count.comparable + count.thin + count.indirect + count.differentUnit;
  const total = [...volume.values()].reduce((a, b) => a + b, 0);
  return {
    ...count,
    listed,
    usableShare: listed ? count.comparable / listed : 0,
    totalVolume: total,
    issuers: [...volume]
      .map(([issuer, v]) => ({ issuer, volume: v, share: total ? v / total : 0 }))
      .sort((a, b) => b.volume - a.volume),
  };
}
