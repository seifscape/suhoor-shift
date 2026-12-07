import { toMinutes, type Day } from "./prayer.ts";

// The plan is one repeating 24-hour day, so every time is minutes on a circle (0-1439).
const DAY = 1440;
export const SLEEP_TARGET = 420;
const SUHOOR = 45;
const MEAL = 30;
const PRAYER = 10;
const BUFFER = 30; // wind-down or get-ready time around a shift or commute
const MIN_SLEEP = 60;

export type BlockKind = "shift" | "commute" | "wake";
export type Block = { kind: BlockKind; start: string; end: string }; // "HH:MM"; end may be past midnight

export const BLOCK_LABEL: Record<BlockKind, string> = { shift: "Shift", commute: "Commute", wake: "Baby wake-up" };

const b = (kind: BlockKind, start: string, end: string): Block => ({ kind, start, end });

export const PROFILES = [
  { id: "night", name: "Night-shift nurse", blocks: [b("commute", "18:30", "19:00"), b("shift", "19:00", "07:30"), b("commute", "07:30", "08:00")] },
  { id: "driver", name: "Driver", blocks: [b("shift", "04:00", "15:00")] },
  { id: "rotating", name: "Evening-rota nurse", blocks: [b("commute", "14:30", "15:00"), b("shift", "15:00", "23:30"), b("commute", "23:30", "00:00")] },
  { id: "parent", name: "New parent", blocks: ["23:00", "02:00", "05:00", "09:00", "13:00", "17:00"].map((t) => b("wake", t, t.replace(":00", ":40"))) },
];

export type ItemKind = "suhoor" | "iftar" | "meal" | "prayer" | "sleep" | "water" | "rest";
export type Item = { kind: ItemKind; label: string; start: number; end: number; note?: string };
export type Conflict = { id: string; title: string; options: string[] };
export type Plan = { items: Item[]; conflicts: Conflict[]; sleepMinutes: number; dayStart: number };

const wrap = (m: number) => ((m % DAY) + DAY) % DAY;
const length = (start: number, end: number) => wrap(end - start);

function mark(mask: Uint8Array, start: number, minutes: number) {
  for (let i = 0; i < minutes; i++) mask[wrap(start + i)] = 1;
}

const overlaps = (mask: Uint8Array, start: number, minutes: number) =>
  Array.from({ length: minutes }, (_, i) => mask[wrap(start + i)]).some(Boolean);

/** First start in [from, from + span] where `minutes` are all free. */
function firstFree(mask: Uint8Array, from: number, span: number, minutes: number) {
  for (let i = 0; i + minutes <= span; i++) {
    if (!overlaps(mask, from + i, minutes)) return wrap(from + i);
  }
}

/** Free runs on the circle. */
function gaps(mask: Uint8Array) {
  const first = mask.indexOf(1);
  if (first < 0) return [{ start: 0, size: DAY }];
  const found: { start: number; size: number }[] = [];
  for (let i = 1, size = 0; i <= DAY; i++) {
    const m = wrap(first + i);
    if (!mask[m]) size++;
    else if (size) {
      found.push({ start: wrap(m - size), size });
      size = 0;
    }
  }
  return found;
}

export function buildPlan(day: Day, blocks: Block[], fasting: boolean): Plan {
  const t = Object.fromEntries(Object.entries(day.times).map(([k, v]) => [k, toMinutes(v)])) as Record<keyof Day["times"], number>;
  const items: Item[] = [];
  const conflicts: Conflict[] = [];

  const duty = new Uint8Array(DAY); // shift or commute
  const driving = new Uint8Array(DAY);
  const working = new Uint8Array(DAY);
  const noSleep = new Uint8Array(DAY);
  for (const block of blocks) {
    if (!block.start || !block.end) continue;
    const start = toMinutes(block.start);
    const size = length(start, toMinutes(block.end));
    if (block.kind === "wake") mark(noSleep, start, size);
    else {
      mark(duty, start, size);
      mark(noSleep, start - BUFFER, size + 2 * BUFFER);
      mark(block.kind === "commute" ? driving : working, start, size);
    }
  }
  const where = (start: number, size: number) => {
    if (!overlaps(driving, start, size)) return "your shift";
    return overlaps(working, start, size) ? "your shift and commute" : "your commute";
  };

  function meal(kind: "suhoor" | "iftar", label: string, start: number, size: number, options: string[]) {
    const clash = overlaps(duty, start, size);
    items.push({ kind, label, start, end: wrap(start + size), note: clash ? `During ${where(start, size)}` : undefined });
    mark(noSleep, start, size);
    if (clash) conflicts.push({ id: kind, title: `${label} falls during ${where(start, size)}`, options });
  }

  if (fasting) {
    meal("suhoor", "Suhoor", wrap(t.Fajr - SUHOOR), SUHOOR, [
      "Pack suhoor and eat it on shift",
      "Take a 15-minute break before Fajr",
    ]);
    meal("iftar", "Iftar", t.Maghrib, MEAL, [
      "Break fast on shift with water and something ready to eat",
      "Break fast, then pray in a 10-minute gap",
      ...(overlaps(driving, t.Maghrib, MEAL) ? ["Pull over safely before breaking the fast"] : []),
    ]);
  }

  const windows = [
    ["Fajr", t.Fajr, t.Sunrise],
    ["Dhuhr", t.Dhuhr, t.Asr],
    ["Asr", t.Asr, t.Maghrib],
    ["Maghrib", t.Maghrib, t.Isha],
    ["Isha", t.Isha, t.Fajr],
  ] as const;
  for (const [name, from, to] of windows) {
    const free = firstFree(duty, from, length(from, to), PRAYER);
    const start = free ?? from;
    let note: string | undefined;
    if (free === undefined) {
      note = `10-minute gap during ${where(from, PRAYER)}`;
      conflicts.push({
        id: name,
        title: `${name} falls entirely within ${where(from, length(from, to))}`,
        options: ["Pray in a 10-minute gap", "Agree a break time with a coworker beforehand"],
      });
    } else if (free !== from) note = "When you're free";
    items.push({ kind: "prayer", label: name, start, end: wrap(start + PRAYER), note });
    mark(noSleep, start, PRAYER);
  }

  // Sleep: bed straight after getting home, then night-time gaps, then the longest, the target is met.
  let sleepMinutes = 0;
  const sleeps: Item[] = [];
  const candidates = gaps(noSleep)
    .map((gap) => ({
      ...gap,
      afterDuty: duty[wrap(gap.start - BUFFER - 1)] === 1,
      night: length(t.Isha, gap.start) < length(t.Isha, t.Fajr),
    }))
    .sort((a, z) => Number(z.afterDuty) - Number(a.afterDuty) || Number(z.night) - Number(a.night) || z.size - a.size);
  for (const gap of candidates) {
    const size = Math.min(gap.size, SLEEP_TARGET - sleepMinutes);
    if (size < MIN_SLEEP || sleeps.length === 4) continue;
    // Off duty: sleep straight away. Otherwise: sleep as late as the next thing allows.
    const start = gap.afterDuty ? gap.start : wrap(gap.start + gap.size - size);
    sleeps.push({ kind: "sleep", label: "Sleep", start, end: wrap(start + size) });
    sleepMinutes += size;
  }
  const longest = [...sleeps].sort((a, z) => length(z.start, z.end) - length(a.start, a.end))[0];
  if (longest) longest.label = "Main sleep";
  items.push(...sleeps);
  if (sleepMinutes < SLEEP_TARGET - MIN_SLEEP) {
    conflicts.push({
      id: "sleep",
      title: `Only ${duration(sleepMinutes)} of sleep fits today`,
      options: ["Add a short nap on a break", "Ask someone to cover one block", "Plan a catch-up on your next day off"],
    });
  }

  const asleep = new Uint8Array(DAY);
  for (const s of sleeps) mark(asleep, s.start, length(s.start, s.end));
  const point = (kind: ItemKind, label: string, at: number, note?: string) => {
    if (!asleep[wrap(at)]) items.push({ kind, label, start: wrap(at), end: wrap(at), note });
  };

  const wake = longest?.end ?? t.Sunrise;
  if (fasting) {
    // Spread drinks across the night, only while awake.
    const night = length(t.Maghrib, t.Fajr);
    for (const share of [0, 0.25, 0.5]) point("water", "Drink water", t.Maghrib + MEAL + Math.round(night * share));
    point("water", "Last water before Fajr", t.Fajr - 10);
    for (const block of blocks.filter((x) => x.kind === "shift" && x.start && x.end)) {
      const start = toMinutes(block.start);
      const fastingMask = new Uint8Array(DAY);
      mark(fastingMask, t.Fajr, length(t.Fajr, t.Maghrib));
      const hours = Array.from({ length: length(start, toMinutes(block.end)) }, (_, i) => wrap(start + i)).filter((m) => fastingMask[m]);
      if (hours.length >= 120) point("rest", "Rest if you can", hours[Math.floor(hours.length / 2)], "Lighter tasks while fasting");
    }
  } else {
    // Spread over awake time, so nothing lands in a sleep block.
    const awake = Array.from({ length: DAY }, (_, i) => wrap(wake + i)).filter((m) => !asleep[m]);
    const share = (s: number) => awake[Math.floor(awake.length * s)];
    [awake[30], share(0.4), share(0.75)].forEach((at, i) => point("meal", `Meal ${i + 1}`, at, duty[at] ? "On a break" : undefined));
    for (const s of [0, 0.2, 0.55, 0.7, 0.9]) point("water", "Drink water", share(s));
  }

  const dayStart = fasting ? wrap(t.Fajr - SUHOOR) : wake;
  items.sort((a, z) => wrap(a.start - dayStart) - wrap(z.start - dayStart));
  return { items, conflicts, sleepMinutes, dayStart };
}

export const duration = (minutes: number) => `${Math.floor(minutes / 60)} h ${minutes % 60} min`;

// Times are already city-local, so format them in UTC to avoid shifting them.
export const clock = (minutes: number) =>
  new Date(minutes * 60_000).toLocaleTimeString([], { hour: "numeric", minute: "2-digit", timeZone: "UTC" });

/** Where a time range sits on a bar that begins at `origin`, as [offset, size] in minutes; split if it runs off the end. */
export function spans(start: number, end: number, origin: number): [number, number][] {
  const offset = wrap(start - origin);
  const size = length(start, end);
  if (offset + size <= DAY) return [[offset, size]];
  return [
    [offset, DAY - offset],
    [0, offset + size - DAY],
  ];
}
