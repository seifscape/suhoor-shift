"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { decodePlan, type PlanInput } from "@/lib/link";
import { fastingMinutes, toMinutes, type Day } from "@/lib/prayer";
import { buildPlan, clock, duration, type Item } from "@/lib/schedule";
import { DayDial } from "../day-dial";
import { button } from "../ui";
import { track } from "../track";
import { useDay } from "../use-day";
import { AddToCalendar } from "./add-to-calendar";
import { Fridge } from "./fridge";
import { Share } from "./share";

const card = "rounded-2xl bg-raised p-4";

const subscribe = (onChange: () => void) => {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
};

/** The list in up to three cards; fasting days are split at Fajr and Maghrib. */
function parts(items: Item[], day: Day, fasting: boolean) {
  if (!fasting) return [{ title: "Through the day", items }];
  const fajr = toMinutes(day.times.Fajr);
  const maghrib = toMinutes(day.times.Maghrib);
  const part = (item: Item) => {
    if (item.kind === "suhoor" || item.label === "Last water before Fajr") return "Before the fast";
    return item.start >= fajr && item.start < maghrib ? "While fasting" : "After Maghrib";
  };
  return ["Before the fast", "While fasting", "After Maghrib"]
    .map((title) => ({ title, items: items.filter((item) => part(item) === title) }))
    .filter((group) => group.items.length);
}

export function PlanView({ shared }: { shared?: { id: string; input: PlanInput } }) {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash, () => null);
  const input = shared?.input ?? (hash === null ? undefined : decodePlan(hash));
  const { day, loading, retry } = useDay(input?.city, input?.date);
  const picked = input?.picks ?? {};

  const plan = input && day ? buildPlan(day, input.blocks, input.fasting) : undefined;

  // A plan someone built counts as "plan"; opening a link someone sent counts as "shared_view".
  const sharedId = shared?.id;
  const ready = !!plan;
  useEffect(() => {
    if (!ready) return;
    if (sharedId) track("shared_view", `view:${sharedId}`);
    else if (new URLSearchParams(window.location.search).get("ref") === "share") track("shared_view", `view:${hash}`);
    else track("plan", `plan:${hash}`);
  }, [ready, sharedId, hash]);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 py-5">
      <Link href="/" className="flex min-h-11 items-center self-start underline underline-offset-4">
        {shared ? "Plan my own day" : "Back to my schedule"}
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight">Your Ramadan day</h1>

      {input === null && <p className="text-warn">This plan link is incomplete. Go back and build your day again.</p>}
      {input && loading && <p className="text-muted">Getting times for {input.city.name}…</p>}
      {input && !loading && !day && (
        <div className="flex flex-col items-start gap-3">
          <p className="text-warn">Couldn’t get prayer times for {input.city.name}.</p>
          <button type="button" onClick={retry} className={button}>
            Try again
          </button>
        </div>
      )}

      {input && day && plan && (
        <>
          <section className="rounded-2xl bg-dawn p-5 text-night">
            <h2 className="font-medium">
              {input.city.name}
              {day.hijri && ` · ${day.hijri}`}
            </h2>
            <p className="text-3xl font-semibold tracking-tight tabular-nums">
              {clock(toMinutes(day.times.Fajr))} – {clock(toMinutes(day.times.Maghrib))}
            </p>
            <p>
              {input.fasting ? `Fasting ${duration(fastingMinutes(day))}` : "Not fasting today"} · {duration(plan.sleepMinutes)} of sleep
              planned
            </p>
          </section>

          <DayDial day={day} blocks={input.blocks} plan={plan} fasting={input.fasting} />

          {!!plan.conflicts.length && (
            <section className={card}>
              <h2 className="pb-1 text-lg font-semibold">Where work gets in the way</h2>
              <ul className="divide-y divide-line">
                {plan.conflicts.map((c) => (
                  <li key={c.id} className="py-3">
                    <p>{c.title}</p>
                    <p className={`text-sm ${picked[c.id] ? "text-dawn" : "text-muted"}`}>{picked[c.id] ?? `Not decided. Option: ${c.options[0]}`}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {parts(plan.items, day, input.fasting).map((group) => (
            <section key={group.title} className={card}>
              <h2 className="pb-1 text-lg font-semibold">{group.title}</h2>
              <ol className="divide-y divide-line">
                {group.items.map((item) => (
                  <li key={`${item.kind}-${item.label}-${item.start}`} className="grid grid-cols-[5rem_1fr] gap-3 py-3">
                    <span className="tabular-nums">{clock(item.start)}</span>
                    <span>
                      <span className="font-medium">{item.label}</span>
                      {item.end !== item.start && <span className="text-muted"> until {clock(item.end)}</span>}
                      {item.note && <span className="block text-sm text-muted">{item.note}</span>}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          ))}

          <AddToCalendar plan={plan} input={input} />

          {/* a new plan must not show the previous plan’s link */}
          <Share key={shared?.id ?? hash} input={input} savedId={shared?.id} />

          <div className="flex flex-col print:hidden">
            <Fridge fasting={input.fasting} />
          </div>
        </>
      )}

      <p className="mt-auto pt-2 text-sm text-muted">
        These are suggestions; move anything that doesn’t suit you. A planning aid, not medical advice or a religious ruling.
      </p>
      <p className="text-sm text-muted">
        Prayer times by{" "}
        <a className="underline underline-offset-4" href="https://aladhan.com">
          AlAdhan
        </a>
        . Location data by{" "}
        <a className="underline underline-offset-4" href="https://open-meteo.com">
          Open-Meteo.com
        </a>{" "}
        (CC BY 4.0), based on GeoNames.
      </p>
    </main>
  );
}
