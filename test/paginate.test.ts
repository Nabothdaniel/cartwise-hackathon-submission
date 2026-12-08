import { test } from "node:test";
import assert from "node:assert/strict";
import { paginate } from "../lib/paginate.ts";

const items = Array.from({ length: 23 }, (_, i) => i + 1);

test("pages split the list and report their range", () => {
  const p = paginate(items, "3");
  assert.deepEqual([p.rows, p.page, p.pages, p.from, p.to], [[21, 22, 23], 3, 3, 21, 23]);
});
test("bad page numbers fall back into range", () => {
  for (const bad of [undefined, "0", "-4", "abc", ""]) assert.equal(paginate(items, bad).page, 1);
  assert.equal(paginate(items, "99").page, 3);
});
test("an empty list is one empty page", () => {
  const p = paginate([], "2");
  assert.deepEqual([p.page, p.pages, p.from, p.to], [1, 1, 0, 0]);
});
