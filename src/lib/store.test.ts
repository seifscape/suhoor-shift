import { test } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { cleanRef, count, createTables, deletePlan, loadPlan, savePlan, stats, type Query } from "./store.ts";
import type { PlanInput } from "./link.ts";

const input: PlanInput = {
  city: { id: 1, name: "Dearborn", latitude: 42.3, longitude: -83.2, timezone: "America/Detroit" },
  date: "2027-02-08",
  blocks: [{ kind: "shift", start: "19:00", end: "07:30" }],
  fasting: true,
  picks: {},
};

test("shared plans and counters against a real Postgres engine", async () => {
  const db = new PGlite();
  const query: Query = async (sql, params) => (await db.query<Record<string, unknown>>(sql, params)).rows;
  await createTables(query);
  await createTables(query); // safe to repeat

  const { id, deleteToken } = await savePlan(query, input);
  assert.deepEqual(await loadPlan(query, id), input);
  assert.equal(await deletePlan(query, id, "wrong token"), false);
  assert.ok(await loadPlan(query, id));
  assert.equal(await deletePlan(query, id, deleteToken), true);
  assert.equal(await loadPlan(query, id), null);

  await count(query, "visit", "reddit");
  await count(query, "visit", "reddit");
  await count(query, "plan", "direct");
  const result = await stats(query);
  assert.deepEqual(result.totals, { visit: 2, plan: 1, share: 0, shared_view: 0 });
  assert.equal(result.refs[0][0], "reddit");
  assert.match(result.since!, /^\d{4}-\d\d-\d\d$/);
  await db.close();
});

test("ref tags are limited to short safe words", () => {
  assert.equal(cleanRef("Mosque-WhatsApp"), "mosque-whatsapp");
  for (const bad of [undefined, "", "a b", "<x>", "x".repeat(25), 7]) assert.equal(cleanRef(bad), "direct");
});
