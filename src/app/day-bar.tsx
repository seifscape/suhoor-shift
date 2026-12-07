import { toMinutes, type Day } from "@/lib/prayer";
import { Block, BLOCK_LABEL, clock, spans, type Item, type Plan } from "@/lib/schedule";

const DAY = 1440;
const pct = (minutes: number) => `${(minutes / DAY) * 100}%`;

const BUSY = { shift: "bg-shift", commute: "bg-shift/55", wake: "bg-wake" };

type Mark = { start: number; end: number; className: string; letter?: string };

// Keep each class name whole and space-separated, or Tailwind will not generate it.
/** The 24-hour picture. The list under it says the same thing in words. */
export function DayBar({ day, blocks, plan, fasting }: { day: Day; blocks: Block[]; plan: Plan; fasting: boolean }) {
  const origin = plan.dayStart - (plan.dayStart % 60);
  const clashes = new Set(plan.conflicts.map((c) => c.id));
  const ring = (item: Item) => (clashes.has(item.label) || clashes.has(item.kind) ? "ring-2 ring-warn" : "");
  const of = (...kinds: Item["kind"][]) => plan.items.filter((i) => kinds.includes(i.kind));
  const used = blocks.filter((b) => b.start && b.end && b.start !== b.end);

  const lanes: { name: string; marks: Mark[] }[] = [
    {
      name: [...new Set(used.map((b) => BLOCK_LABEL[b.kind]))].join(", ") || "No blocks",
      marks: used.map((b) => ({ start: toMinutes(b.start), end: toMinutes(b.end), className: BUSY[b.kind] })),
    },
    { name: "Sleep", marks: of("sleep").map((i) => ({ ...i, className: "bg-sleep" })) },
    {
      name: "Prayer",
      marks: of("prayer").map((i) => ({ start: i.start, end: i.start + 20, className: `bg-ink ${ring(i)}`, letter: i.label[0] })),
    },
    {
      name: fasting ? "Suhoor, iftar, water" : "Meals, water",
      marks: [
        ...of("suhoor", "iftar", "meal").map((i) => ({ start: i.start, end: i.end === i.start ? i.start + 30 : i.end, className: `bg-food ${ring(i)}` })),
        ...of("water").map((i) => ({ start: i.start, end: i.start + 12, className: "bg-water" })),
      ],
    },
  ];

  const fast = fasting ? spans(toMinutes(day.times.Fajr), toMinutes(day.times.Maghrib), origin) : [];
  const summary = `24-hour view starting ${clock(origin)}. ${fasting ? `Fasting from ${clock(toMinutes(day.times.Fajr))} to ${clock(toMinutes(day.times.Maghrib))}. ` : ""}Details are in the list below.`;

  return (
    <figure className="flex flex-col gap-2">
      <div role="img" aria-label={summary} className="relative overflow-hidden rounded-xl bg-raised py-3">
        {fast.map(([offset, size]) => (
          <div key={offset} className="absolute inset-y-0 bg-dawn/25" style={{ left: pct(offset), width: pct(size) }} />
        ))}
        <div className="relative flex flex-col gap-3">
          {lanes.map((lane, index) => (
            <div key={index} className="flex flex-col gap-1">
              <span className="px-2 text-xs font-medium text-ink">{lane.name}</span>
              <div className="relative h-6">
                {lane.marks.flatMap((mark, i) =>
                  spans(mark.start % DAY, mark.end % DAY, origin).map(([offset, size], part) => (
                    <span
                      key={`${i}-${part}`}
                      className={`absolute inset-y-0 rounded-sm transition-[left,width] duration-200 ease-out motion-reduce:transition-none ${mark.className}`}
                      style={{ left: pct(offset), width: pct(size), minWidth: 3 }}
                    />
                  )),
                )}
              </div>
              {lane.name === "Prayer" && (
                <div className="relative h-4 text-xs font-semibold">
                  {lane.marks.map((mark) => (
                    <span key={mark.letter} className="absolute" style={{ left: pct(spans(mark.start, mark.end % DAY, origin)[0][0]) }}>
                      {mark.letter}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
      <div aria-hidden className="flex justify-between text-xs text-muted tabular-nums">
        {[0, 6, 12, 18, 24].map((h) => (
          <span key={h}>{clock((origin + h * 60) % DAY).replace(":00", "")}</span>
        ))}
      </div>
      <figcaption className="text-sm text-muted">
        {fasting && <span className="text-dawn">Amber: fasting, Fajr to Maghrib. </span>}
        {plan.conflicts.some((c) => c.id !== "sleep") && <span className="text-warn">Red outline: clashes with work. </span>}
        Prayer letters: Fajr, Dhuhr, Asr, Maghrib, Isha.
      </figcaption>
    </figure>
  );
}
