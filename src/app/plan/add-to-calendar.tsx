"use client";

import { toIcs } from "@/lib/ics";
import type { PlanInput } from "@/lib/link";
import type { Plan } from "@/lib/schedule";
import { button } from "../ui";

/** Builds the file on the device; the plan is not sent anywhere. */
export function AddToCalendar({ plan, input }: { plan: Plan; input: PlanInput }) {
  function download() {
    const ics = toIcs(plan, input.date, input.city.timezone, input.picks, input.fasting);
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    const link = Object.assign(document.createElement("a"), { href: url, download: `suhoor-shift-${input.date}.ics` });
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  return (
    <div className="flex flex-col gap-2 print:hidden">
      <button type="button" onClick={download} className={`${button} h-14 text-lg`}>
        Add to my calendar
      </button>
      <p className="text-sm text-muted">
        This day only, with alerts 10 minutes before suhoor, iftar and prayers. Open the downloaded file to add it.
      </p>
    </div>
  );
}
