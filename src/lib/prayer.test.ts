import { test } from "node:test";
import assert from "node:assert/strict";
import { fastingMinutes, parseDay } from "./prayer.ts";

const timings = { Fajr: "06:20", Sunrise: "07:38", Dhuhr: "12:47", Asr: "15:31", Maghrib: "17:56 (EST)", Isha: "19:15" };

test("parses times and the fasting window", () => {
  const day = parseDay({ data: { timings } });
  assert.equal(day.times.Maghrib, "17:56");
  assert.equal(fastingMinutes(day), 11 * 60 + 36);
});

test("rejects a response with a missing or invalid time", () => {
  assert.throws(() => parseDay({ data: { timings: { ...timings, Fajr: "-----" } } }), /Fajr/);
  assert.throws(() => parseDay({}), /Fajr/);
});
