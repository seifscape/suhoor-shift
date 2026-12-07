"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { encodePlan, type Picks } from "@/lib/link";
import type { City, Day } from "@/lib/prayer";
import { Block, BLOCK_LABEL, BlockKind, buildPlan, Conflict, PROFILES } from "@/lib/schedule";
import { ClashSheet } from "./clash-sheet";
import { button, choice, field } from "./ui";

// Survives moving to the plan page and back; a reload starts fresh.
let draft: { profile: string; blocks: Block[]; fasting: boolean } | undefined;

export function ScheduleForm({ city, date, day, loading }: { city: City; date: string; day?: Day; loading: boolean }) {
  const router = useRouter();
  const [profile, setProfile] = useState(draft?.profile ?? PROFILES[0].id);
  const [blocks, setBlocks] = useState<Block[]>(draft?.blocks ?? PROFILES[0].blocks);
  const [fasting, setFasting] = useState(draft?.fasting ?? true);

  useEffect(() => {
    draft = { profile, blocks, fasting };
  }, [profile, blocks, fasting]);

  const sheet = useRef<HTMLDialogElement>(null);
  const [clashes, setClashes] = useState<Conflict[]>([]);

  function open(picks: Picks) {
    // Next.js hides this page instead of removing it, so an open modal would keep the plan page frozen.
    sheet.current?.close();
    router.push(`/plan#${encodePlan({ city, date, blocks, fasting, picks })}`);
  }

  const edit = (index: number, change: Partial<Block>) =>
    setBlocks((all) => all.map((x, i) => (i === index ? { ...x, ...change } : x)));

  return (
    <>
    <form
      aria-labelledby="schedule"
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        // Without prayer times the plan page shows its own retry; with clashes, ask first.
        const found = day ? buildPlan(day, blocks, fasting).conflicts : [];
        if (!found.length) return open({});
        setClashes(found);
        sheet.current?.showModal();
      }}
    >
      <h2 id="schedule" className="text-lg font-semibold">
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
              }}
            />
            {p.name}
          </label>
        ))}
      </fieldset>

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
            disabled={blocks.length >= 24}
            onClick={() => setBlocks((all) => [...all, { kind: "shift", start: "09:00", end: "17:00" }])}
            className="min-h-11 self-start rounded-xl border border-line px-4 hover:bg-raised disabled:opacity-60"
          >
            Add a block
          </button>
        </div>
      </details>

      <label className={choice}>
        <input type="checkbox" className="accent-dawn" checked={!fasting} onChange={(e) => setFasting(!e.target.checked)} />
        I’m not fasting today
      </label>

      <button type="submit" disabled={loading} className={`${button} mt-2 h-14 text-lg`}>
        See my day
      </button>
    </form>
    <ClashSheet ref={sheet} clashes={clashes} onDone={open} />
    </>
  );
}
