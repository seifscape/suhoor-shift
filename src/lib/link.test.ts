import { test } from "node:test";
import assert from "node:assert/strict";
import { decodePlan, encodePlan, type PlanInput } from "./link.ts";

const input: PlanInput = {
  city: { id: 1, name: "São Paulo", admin1: undefined, country: "Brazil", latitude: -23.5, longitude: -46.6, timezone: "America/Sao_Paulo" },
  date: "2027-02-08",
  blocks: [{ kind: "shift", start: "19:00", end: "07:30" }],
  fasting: false,
  picks: { Isha: "Pray in a 10-minute gap" },
};

test("a plan survives the round trip through a link", () => {
  assert.deepEqual(decodePlan(`#${encodePlan(input)}`), input);
});

test("choices the app never offered are dropped", () => {
  const hash = `#${encodePlan({ ...input, picks: { Isha: "buy my thing", iftar: "Break fast, then pray in a 10-minute gap" } })}`;
  assert.deepEqual(decodePlan(hash)!.picks, { iftar: "Break fast, then pray in a 10-minute gap" });
});

test("tampered or broken links are rejected", () => {
  const bad = [
    "",
    "#nonsense",
    "#%",
    "#null",
    `#${encodePlan({ ...input, date: "tomorrow" })}`,
    `#${encodePlan({ ...input, blocks: [{ kind: "shift", start: "99:00", end: "07:00" }] })}`,
    `#${encodePlan({ ...input, blocks: Array(25).fill(input.blocks[0]) })}`,
    `#${encodePlan({ ...input, city: { ...input.city, latitude: 500 } })}`,
  ];
  for (const hash of bad) assert.equal(decodePlan(hash), null, hash.slice(0, 60));
});
