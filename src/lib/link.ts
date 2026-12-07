import type { City } from "./prayer.ts";
import { ALL_OPTIONS, type Block } from "./schedule.ts";

export type Picks = Record<string, string>; // clash id -> chosen option
export type PlanInput = { city: City; date: string; blocks: Block[]; fasting: boolean; picks: Picks };

// Kept after the # so it is never sent to a server.
export const encodePlan = (input: PlanInput) => encodeURIComponent(JSON.stringify(input));

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const text = (v: unknown) => (typeof v === "string" ? v.slice(0, 80) : undefined);
const within = (v: unknown, limit: number): v is number => typeof v === "number" && Math.abs(v) <= limit;

/** Anyone can edit a link, so every field is checked. */
export function decodePlan(hash: string): PlanInput | null {
  try {
    const { city, date, blocks, fasting, picks } = JSON.parse(decodeURIComponent(hash.replace(/^#/, "")));
    const ok =
      Number.isInteger(city.id) &&
      !!text(city.name) &&
      !!text(city.timezone) &&
      within(city.latitude, 90) &&
      within(city.longitude, 180) &&
      /^\d{4}-\d\d-\d\d$/.test(date) &&
      typeof fasting === "boolean" &&
      Array.isArray(blocks) &&
      blocks.length <= 24 &&
      blocks.every((b) => ["shift", "commute", "wake"].includes(b.kind) && [b.start, b.end].every((t) => t === "" || TIME.test(t)));
    if (!ok) return null;
    return {
      date,
      fasting,
      // Only choices the app itself offered survive.
      picks: Object.fromEntries(
        Object.entries(picks ?? {})
          .filter(([key, value]) => key.length <= 10 && ALL_OPTIONS.has(value as string))
          .slice(0, 10),
      ) as Picks,
      blocks: blocks.map(({ kind, start, end }: Block) => ({ kind, start, end })),
      city: {
        id: city.id,
        name: text(city.name)!,
        admin1: text(city.admin1),
        country: text(city.country),
        latitude: city.latitude,
        longitude: city.longitude,
        timezone: text(city.timezone)!,
      },
    };
  } catch {
    return null;
  }
}
