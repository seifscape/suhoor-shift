"use client";

import { useState, type Ref } from "react";
import type { Picks } from "@/lib/link";
import type { Conflict } from "@/lib/schedule";

const quiet = "min-h-11 px-2 text-muted underline underline-offset-4 hover:text-ink disabled:invisible";

/** One question per clash, then on to the plan. Escape or Close keeps you on the schedule. */
export function ClashSheet({ ref, clashes, onDone }: { ref: Ref<HTMLDialogElement>; clashes: Conflict[]; onDone: (picks: Picks) => void }) {
  const [index, setIndex] = useState(0);
  const [picks, setPicks] = useState<Picks>({});
  const clash = clashes[Math.min(index, clashes.length - 1)];

  function next(chosen: Picks) {
    setPicks(chosen);
    if (index + 1 < clashes.length) return setIndex(index + 1);
    setIndex(0);
    // Drop answers left over from an earlier schedule.
    onDone(Object.fromEntries(clashes.flatMap((c) => (chosen[c.id] ? [[c.id, chosen[c.id]]] : []))));
  }

  return (
    <dialog
      ref={ref}
      onClose={() => setIndex(0)}
      aria-labelledby="clash-title"
      className="m-0 mx-auto mt-auto w-full max-w-md rounded-t-2xl bg-raised p-5 pb-8 text-ink backdrop:bg-black/70"
    >
      {clash && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted tabular-nums">
              Question {index + 1} of {clashes.length}
            </p>
            <form method="dialog">
              <button type="submit" className={quiet}>
                Close
              </button>
            </form>
          </div>
          <div className="flex flex-col gap-1">
            <h2 id="clash-title" aria-live="polite" className="text-2xl font-semibold tracking-tight text-balance">
              {clash.title}
            </h2>
            <p className="text-muted">What will you do?</p>
          </div>
          <div className="flex flex-col gap-2">
            {clash.options.map((option) => (
              <button
                key={`${clash.id}-${option}`}
                type="button"
                onClick={() => next({ ...picks, [clash.id]: option })}
                className={`min-h-14 rounded-xl px-4 py-3 text-left font-medium ${picks[clash.id] === option ? "bg-dawn text-night" : "bg-night hover:bg-line"}`}
              >
                {option}
              </button>
            ))}
          </div>
          <div className="flex justify-between">
            <button type="button" disabled={index === 0} onClick={() => setIndex(index - 1)} className={quiet}>
              Back
            </button>
            <button type="button" onClick={() => next(picks)} className={quiet}>
              Decide later
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
