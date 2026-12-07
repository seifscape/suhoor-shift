"use client";

import { useState, useSyncExternalStore } from "react";
import { encodePlan, type PlanInput } from "@/lib/link";
import { button } from "../ui";
import { currentRef } from "../track";

const quiet = "min-h-11 rounded-xl border border-line px-4 hover:bg-night disabled:opacity-60";
const keyFor = (id: string) => `delete:${id}`;

const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

/** Make a link to this plan, and delete it again from the browser that made it. */
export function Share({ input, savedId }: { input: PlanInput; savedId?: string }) {
  const [made, setMade] = useState<{ id?: string; url: string }>();
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [deleted, setDeleted] = useState(false);

  const id = made?.id ?? savedId;
  const token = useSyncExternalStore(
    () => () => {},
    () => (id ? read(keyFor(id)) : null),
    () => null,
  );

  async function hand(url: string) {
    try {
      if (navigator.share) {
        await navigator.share({ title: "My Ramadan day", url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setStatus("Link copied.");
    } catch {
      setStatus("Copy the link below.");
    }
  }

  async function share() {
    setBusy(true);
    setStatus("");
    try {
      const res = await fetch("/api/plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input, ref: currentRef() }),
        signal: AbortSignal.timeout(10_000),
      });
      const body = await res.json();
      let url: string;
      if (res.ok) {
        try {
          localStorage.setItem(keyFor(body.id), body.deleteToken);
        } catch {}
        url = `${location.origin}/p/${body.id}?ref=share`;
        setMade({ id: body.id, url });
      } else if (res.status === 503) {
        // No database: the link carries the plan itself.
        url = `${location.origin}/plan?ref=share#${encodePlan(input)}`;
        setMade({ url });
      } else {
        setStatus(body.error);
        return;
      }
      setDeleted(false);
      await hand(url);
    } catch {
      setStatus("Couldn’t make the link. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!id || !token) return;
    setBusy(true);
    const res = await fetch(`/api/plans/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } }).catch(() => null);
    setBusy(false);
    if (!res?.ok) {
      setStatus("Couldn’t delete the link. Try again.");
      return;
    }
    try {
      localStorage.removeItem(keyFor(id));
    } catch {}
    setMade(undefined);
    setDeleted(true);
    setStatus("Link deleted. It no longer opens.");
  }

  return (
    <section aria-labelledby="share" className="flex flex-col gap-3 rounded-2xl bg-raised p-4 print:hidden">
      <h2 id="share" className="text-lg font-semibold">
        Share this day
      </h2>
      <p className="text-sm text-muted">
        Anyone with the link sees your city, schedule and plan, including whether you’re fasting. No name or account is attached.
      </p>
      {!savedId && !deleted && (
        <button type="button" onClick={share} disabled={busy} className={button}>
          {busy ? "Working…" : "Share a link"}
        </button>
      )}
      {made && <p className="text-sm break-all select-all">{made.url}</p>}
      {made && !made.id && <p className="text-sm text-muted">This link carries the plan itself, so it can’t be deleted.</p>}
      <p aria-live="polite" className="text-sm text-dawn">
        {status}
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => window.print()} className={quiet}>
          Print or save as PDF
        </button>
        {token && !deleted && (
          <button type="button" onClick={remove} disabled={busy} className={`${quiet} text-warn`}>
            Delete shared link
          </button>
        )}
      </div>
    </section>
  );
}
