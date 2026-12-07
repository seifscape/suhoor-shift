import { toMinutes, type Day } from "@/lib/prayer";
import { Block, BLOCK_LABEL, clock, spans, type Plan } from "@/lib/schedule";

const DAY = 1440;
const pct = (minutes: number) => `${(minutes / DAY) * 100}%`;
const at = (offset: number, size: number) => ({ left: pct(offset), width: pct(size) });

// Keep each class name whole, or Tailwind will not generate it.
const FILL = { shift: "bg-shift", commute: "bg-shift/50", wake: "bg-wake", sleep: "bg-sleep" };
const LABEL = { shift: "Shift", commute: "Drive", wake: "Baby", sleep: "Sleep" };

/** The 24-hour picture. The list under it says the same thing in words. */
export function DayBar({ day, blocks, plan, fasting }: { day: Day; blocks: Block[]; plan: Plan; fasting: boolean }) {
  const origin = plan.dayStart - (plan.dayStart % 60);
  const clashes = new Set(plan.conflicts.map((c) => c.id));
  const used = blocks.filter((b) => b.start && b.end && b.start !== b.end);
  const prayers = plan.items.filter((i) => i.kind === "prayer");

  const segments = [
    ...used.map((b) => ({ kind: b.kind, start: toMinutes(b.start), end: toMinutes(b.end) })),
    ...plan.items.filter((i) => i.kind === "sleep").map((i) => ({ kind: "sleep" as const, start: i.start, end: i.end })),
  ];
  const fajr = toMinutes(day.times.Fajr);
  const maghrib = toMinutes(day.times.Maghrib);
  const kinds = [...new Set(segments.map((s) => s.kind))];

  return (
    <figure className="flex flex-col gap-4 rounded-2xl bg-raised p-4">
      <figcaption className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {fasting && (
          <span className="flex w-full items-center gap-2 font-medium text-dawn">
            <span className="h-1.5 w-4 rounded-full bg-dawn" />
            Fasting {clock(fajr)} – {clock(maghrib)}
          </span>
        )}
        {kinds.map((kind) => (
          <span key={kind} className="flex items-center gap-2 text-muted">
            <span className={`size-3 rounded-sm ${FILL[kind]}`} />
            {kind === "sleep" ? "Sleep" : BLOCK_LABEL[kind]}
          </span>
        ))}
      </figcaption>

      <div
        role="img"
        aria-label={`24-hour view starting ${clock(origin)}. Details are in the lists below.`}
        className="flex flex-col gap-1.5"
      >
        {fasting && (
          <div className="relative h-1.5">
            {spans(fajr, maghrib, origin).map(([offset, size]) => (
              <span key={offset} className="absolute inset-y-0 rounded-full bg-dawn" style={at(offset, size)} />
            ))}
          </div>
        )}
        <div className="relative h-11 overflow-hidden rounded-lg bg-night">
          {segments.flatMap((segment, i) =>
            spans(segment.start, segment.end, origin).map(([offset, size], part) => (
              <span
                key={`${i}-${part}`}
                className={`absolute inset-y-0 flex items-center justify-center overflow-hidden border-r border-night text-xs font-semibold text-night ${FILL[segment.kind]}`}
                style={at(offset, size)}
              >
                {size >= DAY / 10 && LABEL[segment.kind]}
              </span>
            )),
          )}
        </div>
        <div className="relative h-2.5">
          {prayers.map((p) => (
            <span
              key={p.label}
              className={`absolute inset-y-0 w-0.5 rounded-full ${clashes.has(p.label) ? "bg-warn" : "bg-ink"}`}
              style={{ left: pct(spans(p.start, p.end, origin)[0][0]) }}
            />
          ))}
        </div>
        <div className="flex justify-between text-xs text-muted tabular-nums">
          {[0, 6, 12, 18, 24].map((h) => (
            <span key={h}>{clock((origin + h * 60) % DAY).replace(":00", "")}</span>
          ))}
        </div>
      </div>

      <p className="border-t border-line pt-3 text-sm text-muted">When your plan has you pray</p>
      <ul aria-label="Prayer slots" className="-mt-2 grid grid-cols-5 text-center">
        {prayers
          .slice()
          .sort((a, z) => toMinutes(day.times[a.label as keyof Day["times"]]) - toMinutes(day.times[z.label as keyof Day["times"]]))
          .map((p) => (
            <li key={p.label} className={clashes.has(p.label) ? "text-warn" : ""}>
              <span className="block text-xs">{p.label}</span>
              <span className="block text-sm font-semibold tabular-nums">{clock(p.start).replace(/\s?[AP]M/i, "")}</span>
            </li>
          ))}
      </ul>
      {prayers.some((p) => clashes.has(p.label)) && <p className="text-sm text-warn">Red: that prayer falls during work.</p>}
    </figure>
  );
}
