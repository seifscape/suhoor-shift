import { fastingMinutes, toMinutes, type Day } from "@/lib/prayer";
import { Block, BLOCK_LABEL, clock, type Plan } from "@/lib/schedule";

const DAY = 1440;

// Keep each class name whole, or Tailwind will not generate it.
const STROKE = { shift: "stroke-shift", commute: "stroke-commute", wake: "stroke-wake", sleep: "stroke-sleep" };
const SWATCH = { shift: "bg-shift", commute: "bg-commute", wake: "bg-wake", sleep: "bg-sleep" };

const short = (minutes: number) => `${Math.floor(minutes / 60)}h ${minutes % 60}m`;

/** Part of a ring on a 24-hour clock face with midnight at the top; ranges past midnight wrap by themselves. */
function Arc({ r, width, start, end, className }: { r: number; width: number; start: number; end: number; className: string }) {
  const size = (end - start + DAY) % DAY;
  const drawn = Math.max(size - 4, 3); // a hairline gap between neighbours
  return (
    <circle
      r={r}
      fill="none"
      strokeWidth={width}
      pathLength={DAY}
      strokeDasharray={`${drawn} ${DAY - drawn}`}
      strokeDashoffset={-start}
      transform="rotate(-90)"
      className={className}
    />
  );
}

const point = (minutes: number, r: number) => {
  const angle = (minutes / DAY) * 2 * Math.PI - Math.PI / 2;
  return { x: Math.round(Math.cos(angle) * r * 10) / 10, y: Math.round(Math.sin(angle) * r * 10) / 10 };
};

/** The 24-hour picture. The lists under it say the same thing in words. */
export function DayDial({ day, blocks, plan, fasting }: { day: Day; blocks: Block[]; plan: Plan; fasting: boolean }) {
  const clashes = new Set(plan.conflicts.map((c) => c.id));
  const prayers = plan.items.filter((i) => i.kind === "prayer");
  const segments = [
    ...blocks
      .filter((b) => b.start && b.end && b.start !== b.end)
      .map((b) => ({ kind: b.kind, start: toMinutes(b.start), end: toMinutes(b.end) })),
    ...plan.items.filter((i) => i.kind === "sleep").map((i) => ({ kind: "sleep" as const, start: i.start, end: i.end })),
  ];
  const kinds = [...new Set(segments.map((s) => s.kind))];
  const fajr = toMinutes(day.times.Fajr);
  const maghrib = toMinutes(day.times.Maghrib);
  const slot = (label: string) => toMinutes(day.times[label as keyof Day["times"]]);

  return (
    <figure className="flex flex-col gap-4 rounded-2xl bg-raised p-4">
      <svg
        viewBox="-165 -165 330 330"
        role="img"
        aria-label={`24-hour clock of your day. ${fasting ? `Fasting from ${clock(fajr)} to ${clock(maghrib)}. ` : ""}Details are in the lists below.`}
        className="w-full"
      >
        <circle r={150} fill="none" strokeWidth={14} className="stroke-night" />
        <circle r={112} fill="none" strokeWidth={46} className="stroke-night" />
        {fasting && <Arc r={150} width={14} start={fajr} end={maghrib} className="stroke-dawn" />}
        {segments.map((s, i) => (
          <Arc key={i} r={112} width={46} start={s.start} end={s.end} className={STROKE[s.kind]} />
        ))}
        {prayers.map((p) => (
          <circle key={p.label} {...{ cx: point(p.start, 150).x, cy: point(p.start, 150).y }} r={6} strokeWidth={3} className={`stroke-night ${clashes.has(p.label) ? "fill-warn" : "fill-ink"}`} />
        ))}
        {[0, 360, 720, 1080].map((m) => (
          <text key={m} {...point(m, 76)} textAnchor="middle" dominantBaseline="central" className="fill-muted text-[11px]">
            {["12 AM", "6 AM", "12 PM", "6 PM"][m / 360]}
          </text>
        ))}
        <text textAnchor="middle" y={fasting ? -8 : -2} className={`text-[26px] font-semibold ${fasting ? "fill-dawn" : "fill-ink"}`}>
          {fasting ? short(fastingMinutes(day)) : short(plan.sleepMinutes)}
        </text>
        <text textAnchor="middle" y={fasting ? 8 : 16} className="fill-muted text-[12px]">
          {fasting ? "fasting" : "of sleep"}
        </text>
        {fasting && (
          <text textAnchor="middle" y={30} className="fill-ink text-[13px] font-medium">
            {short(plan.sleepMinutes)} sleep
          </text>
        )}
      </svg>

      <figcaption className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-muted">
        {fasting && (
          <span className="flex items-center gap-2">
            <span className="size-3 rounded-full bg-dawn" />
            Fasting
          </span>
        )}
        {kinds.map((kind) => (
          <span key={kind} className="flex items-center gap-2">
            <span className={`size-3 rounded-full ${SWATCH[kind]}`} />
            {kind === "sleep" ? "Sleep" : BLOCK_LABEL[kind]}
          </span>
        ))}
      </figcaption>

      <p className="border-t border-line pt-3 text-sm text-muted">When your plan has you pray (dots on the outer ring)</p>
      <ul aria-label="Prayer slots" className="-mt-2 grid grid-cols-5 text-center">
        {prayers
          .slice()
          .sort((a, z) => slot(a.label) - slot(z.label))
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
