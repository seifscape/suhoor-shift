// All SQL for shared plans and counters. Takes any Postgres query function, so tests can run it for real.
import { createHash, randomBytes } from "node:crypto";
import type { PlanInput } from "./link.ts";

export type Query = (sql: string, params?: unknown[]) => Promise<Record<string, unknown>[]>;
export const EVENTS = ["visit", "plan", "share", "shared_view"] as const;
export type EventKind = (typeof EVENTS)[number];

export async function createTables(query: Query) {
  await query(`create table if not exists plans (
    id text primary key, input jsonb not null,
    delete_hash text not null, created_at timestamptz not null default now())`);
  // Daily totals only: no visitor ids, IP addresses or timestamps.
  await query(`create table if not exists events (
    day date not null default current_date, kind text not null, ref text not null,
    count integer not null default 0, primary key (day, kind, ref))`);
}

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

export async function savePlan(query: Query, input: PlanInput) {
  const id = randomBytes(9).toString("base64url");
  const deleteToken = randomBytes(24).toString("base64url");
  await query("insert into plans (id, input, delete_hash) values ($1, $2, $3)", [id, JSON.stringify(input), hash(deleteToken)]);
  return { id, deleteToken };
}

export async function loadPlan(query: Query, id: string) {
  const [row] = await query("select input from plans where id = $1", [id]);
  return row ? (row.input as PlanInput) : null;
}

export async function deletePlan(query: Query, id: string, token: string) {
  const rows = await query("delete from plans where id = $1 and delete_hash = $2 returning id", [id, hash(token)]);
  return rows.length > 0;
}

export const cleanRef = (ref: unknown) => (typeof ref === "string" && /^[a-z0-9_-]{1,24}$/i.test(ref) ? ref.toLowerCase() : "direct");

export async function count(query: Query, kind: EventKind, ref: string) {
  await query(
    `insert into events (kind, ref, count) values ($1, $2, 1)
     on conflict (day, kind, ref) do update set count = events.count + 1`,
    [kind, ref],
  );
}

export async function stats(query: Query) {
  const rows = await query("select ref, kind, sum(count)::int as total from events group by ref, kind");
  const [first] = await query("select to_char(min(day), 'YYYY-MM-DD') as day from events");
  const totals = Object.fromEntries(EVENTS.map((k) => [k, 0])) as Record<EventKind, number>;
  const refs = new Map<string, Record<EventKind, number>>();
  for (const row of rows) {
    const kind = row.kind as EventKind;
    const ref = row.ref as string;
    const total = Number(row.total);
    totals[kind] += total;
    if (!refs.has(ref)) refs.set(ref, { visit: 0, plan: 0, share: 0, shared_view: 0 });
    refs.get(ref)![kind] = total;
  }
  return {
    since: (first?.day as string | null) ?? null,
    totals,
    refs: [...refs].sort(([, a], [, z]) => z.visit - a.visit).slice(0, 20),
  };
}
