import { test } from "node:test";
import assert from "node:assert/strict";
import { toMinutes, type Day } from "./prayer.ts";
import { buildPlan, PROFILES, SLEEP_TARGET, spans, type Block, type Plan } from "./schedule.ts";

// Dearborn, 1 Ramadan 1448
const day: Day = { method: "ISNA", times: { Fajr: "06:20", Sunrise: "07:38", Dhuhr: "12:47", Asr: "15:31", Maghrib: "17:56", Isha: "19:15" } };
const blocks = (id: string) => PROFILES.find((p) => p.id === id)!.blocks;
const ids = (plan: Plan) => plan.conflicts.map((c) => c.id);
const minutes = (start: number, end: number) => Array.from({ length: (end - start + 1440) % 1440 }, (_, i) => (start + i) % 1440);

function assertNeverAsleepOnDuty(plan: Plan, input: Block[]) {
  const busy = new Set(input.flatMap((x) => minutes(toMinutes(x.start), toMinutes(x.end))));
  for (const s of plan.items.filter((i) => i.kind === "sleep")) {
    assert.ok(!minutes(s.start, s.end).some((m) => busy.has(m)), `sleep ${s.start}-${s.end} overlaps a block`);
  }
}

for (const profile of PROFILES) {
  for (const fasting of [true, false]) {
    test(`${profile.name}, fasting ${fasting}: five prayers, sleep never overlaps a block`, () => {
      const plan = buildPlan(day, profile.blocks, fasting);
      assert.equal(plan.items.filter((i) => i.kind === "prayer").length, 5);
      assert.ok(plan.sleepMinutes <= SLEEP_TARGET);
      assert.equal(plan.items.filter((i) => i.kind === "suhoor" || i.kind === "iftar").length, fasting ? 2 : 0);
      assertNeverAsleepOnDuty(plan, profile.blocks);
    });
  }
}

test("not fasting: three meals on every profile", () => {
  for (const profile of PROFILES) {
    assert.equal(buildPlan(day, profile.blocks, false).items.filter((i) => i.kind === "meal").length, 3, profile.name);
  }
});

test("night shift: Isha and Fajr clash, iftar is before the shift, sleeps after getting home", () => {
  const plan = buildPlan(day, blocks("night"), true);
  assert.deepEqual(ids(plan).filter((id) => id === "Isha" || id === "Fajr" || id === "iftar"), ["Fajr", "Isha"]);
  assert.ok(ids(plan).includes("suhoor"));
  assert.equal(plan.items.find((i) => i.label === "Main sleep")!.start, toMinutes("08:30"));
  assert.ok(plan.sleepMinutes >= SLEEP_TARGET - 60);
});

test("no sleep block is shorter than an hour", () => {
  for (const profile of PROFILES) {
    for (const s of buildPlan(day, profile.blocks, true).items.filter((i) => i.kind === "sleep")) {
      assert.ok(minutes(s.start, s.end).length >= 60, `${profile.name}: ${s.start}-${s.end}`);
    }
  }
});

test("driver: suhoor clashes on the road, main sleep ends before the early start", () => {
  const plan = buildPlan(day, blocks("driver"), true);
  assert.ok(ids(plan).includes("suhoor"));
  assert.equal(plan.items.find((i) => i.label === "Main sleep")!.end, toMinutes("03:30"));
});

test("evening shift: Maghrib clashes mid-shift with a break-fast option", () => {
  const plan = buildPlan(day, blocks("rotating"), true);
  const iftar = plan.conflicts.find((c) => c.id === "iftar")!;
  assert.match(iftar.title, /your shift/);
  assert.match(iftar.options[0], /Break fast on shift/);
  const afterWork = plan.items.find((i) => i.start === toMinutes("00:30") && i.kind === "sleep")!;
  assert.ok(minutes(afterWork.start, afterWork.end).length >= 240);
});

test("new parent: sleep is split around wake-ups", () => {
  const plan = buildPlan(day, blocks("parent"), true);
  const sleeps = plan.items.filter((i) => i.kind === "sleep");
  assert.ok(sleeps.length >= 3);
  assert.ok(sleeps.some((s) => minutes(s.start, s.end).includes(toMinutes("01:00"))), "some sleep in the middle of the night");
});

test("a day with no free time reports no sleep instead of failing", () => {
  const plan = buildPlan(day, [{ kind: "shift", start: "00:00", end: "12:00" }, { kind: "shift", start: "12:00", end: "00:00" }], true);
  assert.equal(plan.sleepMinutes, 0);
  assert.ok(ids(plan).includes("sleep"));
});

test("no blocks: no clashes", () => {
  assert.deepEqual(buildPlan(day, [], true).conflicts, []);
});

test("a range running off the end of the bar is split in two", () => {
  assert.deepEqual(spans(toMinutes("23:00"), toMinutes("01:00"), 0), [[1380, 60], [0, 60]]);
  assert.deepEqual(spans(toMinutes("06:00"), toMinutes("07:00"), toMinutes("05:00")), [[60, 60]]);
});
