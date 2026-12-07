"use client";

import { useState } from "react";
import type { Day } from "@/lib/prayer";
import { Block, BLOCK_LABEL, BlockKind, buildPlan, clock, duration, PROFILES } from "@/lib/schedule";
import { DayBar } from "./day-bar";
import { choice, field } from "./ui";

export function Planner({ day }: { day?: Day }) {
  const [profile, setProfile] = useState(PROFILES[0].id);
  const [blocks, setBlocks] = useState<Block[]>(PROFILES[0].blocks);
  const [fasting, setFasting] = useState(true);
  const [picked, setPicked] = useState<Record<string, string>>({});

  const plan = day && buildPlan(day, blocks, fasting);
  const edit = (index: number, change: Partial<Block>) =>
    setBlocks((all) => all.map((x, i) => (i === index ? { ...x, ...change } : x)));

  return (
    <>
      <section aria-labelledby="schedule" className="flex flex-col gap-4">
        <h2 id="schedule" className="sr-only">
          Your schedule
        </h2>
        <fieldset className="grid grid-cols-2 gap-2">
          <legend className="sr-only">Start from a profile</legend>
          {PROFILES.map((p) => (
            <label key={p.id} className={choice}>
              <input
                type="radio"
                name="profile"
                className="accent-dawn"
                checked={profile === p.id}
                onChange={() => {
                  setProfile(p.id);
                  setBlocks(p.blocks);
                  setPicked({});
                }}
              />
              {p.name}
            </label>
          ))}
        </fieldset>

      </section>

      {plan && <DayBar day={day!} blocks={blocks} plan={plan} fasting={fasting} />}

      <div className="flex flex-col gap-3">
        <details>
          <summary className="min-h-11 cursor-pointer py-2 underline underline-offset-4">Edit shifts and wake-ups</summary>
          <div className="flex flex-col gap-3 pt-2">
        <ul className="flex flex-col gap-3">
          {blocks.map((block, i) => (
            <li key={i} className="grid grid-cols-2 gap-2">
              <select
                aria-label={`Block ${i + 1} type`}
                value={block.kind}
                onChange={(e) => edit(i, { kind: e.target.value as BlockKind })}
                className={field}
              >
                {Object.entries(BLOCK_LABEL).map(([kind, label]) => (
                  <option key={kind} value={kind}>
                    {label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setBlocks((all) => all.filter((_, j) => j !== i))}
                className="h-12 justify-self-end rounded-xl px-3 text-muted underline underline-offset-4 hover:text-ink"
              >
                Remove<span className="sr-only"> block {i + 1}</span>
              </button>
              {(["start", "end"] as const).map((side) => (
                <label key={side} className="flex items-center gap-2 text-sm text-muted">
                  {side === "start" ? "From" : "To"}
                  <input type="time" value={block[side]} onChange={(e) => edit(i, { [side]: e.target.value })} className={field} />
                </label>
              ))}
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => setBlocks((all) => [...all, { kind: "shift", start: "09:00", end: "17:00" }])}
          className="min-h-11 self-start rounded-xl border border-line px-4 hover:bg-raised"
        >
          Add a block
        </button>
          </div>
        </details>

        <label className={choice}>
          <input type="checkbox" className="accent-dawn" checked={!fasting} onChange={(e) => setFasting(!e.target.checked)} />
          I’m not fasting today
        </label>
      </div>

      <section aria-labelledby="plan" className="flex flex-col gap-4">
        <h2 id="plan" className="text-lg font-semibold">
          Your day
        </h2>
        {!plan && <p className="text-muted">Your plan appears once the prayer times load.</p>}
        {plan && (
          <>
            <p className="text-muted">{duration(plan.sleepMinutes)} of sleep planned. These are suggestions; move anything that doesn’t suit you.</p>

            {plan.conflicts.map((c) => (
              <fieldset key={c.id} className="flex flex-col gap-2 rounded-xl border border-warn p-4">
                <legend className="px-1 font-medium text-warn">{c.title}</legend>
                {c.options.map((option) => (
                  <label key={option} className={choice}>
                    <input
                      type="radio"
                      name={`conflict-${c.id}`}
                      className="accent-dawn"
                      checked={picked[c.id] === option}
                      onChange={() => setPicked((all) => ({ ...all, [c.id]: option }))}
                    />
                    {option}
                  </label>
                ))}
              </fieldset>
            ))}

            <ol className="divide-y divide-line border-y border-line">
              {plan.items.map((item) => (
                <li key={`${item.kind}-${item.label}-${item.start}`} className="grid grid-cols-[5.5rem_1fr] gap-3 py-3">
                  <span className="tabular-nums">{clock(item.start)}</span>
                  <span>
                    <span className="font-medium">{item.label}</span>
                    {item.end !== item.start && <span className="text-muted"> until {clock(item.end)}</span>}
                    {item.note && <span className="block text-sm text-muted">{item.note}</span>}
                    {(picked[item.label] ?? picked[item.kind]) && (
                      <span className="block text-sm text-dawn">Your choice: {picked[item.label] ?? picked[item.kind]}</span>
                    )}
                  </span>
                </li>
              ))}
            </ol>
          </>
        )}
      </section>
    </>
  );
}
