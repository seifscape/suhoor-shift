import type { Plan } from "./schedule.ts";

const KINDS = ["suhoor", "iftar", "meal", "prayer", "sleep"]; // water and rest would clutter a calendar
const ALERTS = ["suhoor", "iftar", "prayer"];

/** The instant when clocks in `timeZone` show `minutes` after midnight on `date`. */
export function zoned(date: string, minutes: number, timeZone: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  const wall = Date.UTC(y, m - 1, d, 0, minutes);
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
  const offset = (instant: number) => {
    const p = Object.fromEntries(format.formatToParts(instant).map((x) => [x.type, Number(x.value)]));
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - instant;
  };
  // Second pass settles the days when the offset changes.
  return new Date(wall - offset(wall - offset(wall)));
}

const stamp = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
const escape = (text: string) => text.replace(/[\;,]/g, "\\$&").replace(/\n/g, "\\n");
// Calendar files limit line length; continuation lines start with a space.
const fold = (line: string) => line.match(/.{1,60}/gu)!.join("\r\n ");

/** One day of the plan as a calendar file. */
export function toIcs(plan: Plan, date: string, timeZone: string, picks: Record<string, string>, fasting: boolean, now = new Date()) {
  // On a fasting day, times earlier on the clock than suhoor belong to the night that ends the day.
  const dayStart = fasting ? plan.dayStart : 0;
  const events = plan.items
    .filter((item) => KINDS.includes(item.kind))
    .flatMap((item) => {
      const start = item.start < dayStart ? item.start + 1440 : item.start;
      const size = (item.end - item.start + 1440) % 1440 || 30;
      const notes = [item.note, picks[item.label] ?? picks[item.kind], "Planned with Suhoor Shift. A planning aid only."];
      return [
        "BEGIN:VEVENT",
        // Stable id, so adding the same day again updates it instead of duplicating.
        `UID:${date}-${item.kind}-${item.label.replace(/\s/g, "")}-${item.start}@suhoor-shift`,
        `DTSTAMP:${stamp(now)}`,
        `DTSTART:${stamp(zoned(date, start, timeZone))}`,
        `DTEND:${stamp(zoned(date, start + size, timeZone))}`,
        `SUMMARY:${escape(item.label)}`,
        `DESCRIPTION:${escape(notes.filter(Boolean).join("\n"))}`,
        ...(ALERTS.includes(item.kind)
          ? ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${escape(item.label)}`, "TRIGGER:-PT10M", "END:VALARM"]
          : []),
        "END:VEVENT",
      ];
    });
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Suhoor Shift//EN", ...events, "END:VCALENDAR", ""].map((l) => (l ? fold(l) : l)).join("\r\n");
}
