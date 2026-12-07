import { test } from "node:test";
import assert from "node:assert/strict";
import { toIcs, zoned } from "./ics.ts";
import { buildPlan, PROFILES } from "./schedule.ts";
import type { Day } from "./prayer.ts";

const day: Day = { method: "ISNA", times: { Fajr: "06:20", Sunrise: "07:38", Dhuhr: "12:47", Asr: "15:31", Maghrib: "17:56", Isha: "19:15" } };

test("city wall-clock times become the right instants, including across daylight saving", () => {
  assert.equal(zoned("2027-02-08", 380, "America/Detroit").toISOString(), "2027-02-08T11:20:00.000Z");
  assert.equal(zoned("2027-03-15", 360, "America/Detroit").toISOString(), "2027-03-15T10:00:00.000Z");
  assert.equal(zoned("2027-02-08", 380, "Asia/Kolkata").toISOString(), "2027-02-08T00:50:00.000Z");
});

test("calendar file has the plan's events, alerts and next-day times", () => {
  const evening = PROFILES.find((p) => p.id === "rotating")!;
  const plan = buildPlan(day, evening.blocks, true);
  const ics = toIcs(plan, "2027-02-08", "America/Detroit", { iftar: "Break fast, then pray in a 10-minute gap" }, true);
  const unfolded = ics.replace(/\r\n /g, "");
  assert.ok(ics.startsWith("BEGIN:VCALENDAR\r\n") && ics.endsWith("END:VCALENDAR\r\n"));
  assert.ok(ics.split("\r\n").every((line) => line.length <= 75));
  assert.equal(unfolded.match(/BEGIN:VEVENT/g)!.length, plan.items.filter((i) => ["suhoor", "iftar", "prayer", "sleep"].includes(i.kind)).length);
  assert.equal(unfolded.match(/BEGIN:VALARM/g)!.length, 7); // suhoor, iftar, five prayers
  assert.match(unfolded, /Break fast\\, then pray/);
  // Sleep at 00:30 follows the evening shift, so it is on the 9th (05:30 UTC).
  assert.match(unfolded, /DTSTART:20270209T053000Z/);
  assert.doesNotMatch(unfolded, /SUMMARY:Drink water/);
});
