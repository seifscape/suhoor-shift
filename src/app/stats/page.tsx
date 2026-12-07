import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { database } from "@/lib/db";
import { stats } from "@/lib/store";

export const metadata: Metadata = { title: "Counts · Suhoor Shift" };

const COLUMNS = [
  ["visit", "Visits"],
  ["plan", "Plans made"],
  ["share", "Links shared"],
  ["shared_view", "Links opened"],
] as const;

export const instant = false;

export default async function StatsPage() {
  await connection(); // always read fresh numbers
  const query = await database().catch(() => null);
  const data = query ? await stats(query).catch(() => null) : null;

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 py-5">
      <Link href="/" className="underline underline-offset-4">
        Back to the planner
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight">Counts</h1>

      {!data && <p className="text-muted">Counting isn’t connected right now, so there are no numbers to show.</p>}
      {data && (
        <>
          <p className="text-muted">{data.since ? `Since ${data.since}.` : "Nothing counted yet."}</p>
          <dl className="grid grid-cols-2 gap-2">
            {COLUMNS.map(([kind, label]) => (
              <div key={kind} className="rounded-2xl bg-raised p-4">
                <dt className="text-sm text-muted">{label}</dt>
                <dd className="text-3xl font-semibold tabular-nums">{data.totals[kind]}</dd>
              </div>
            ))}
          </dl>
          {!!data.refs.length && (
            <div className="rounded-2xl bg-raised p-4">
              <table className="w-full text-left text-sm tabular-nums">
                <caption className="pb-2 text-left text-muted">By where people came from (?ref=)</caption>
                <thead className="text-muted">
                  <tr>
                    <th className="font-medium">Source</th>
                    {COLUMNS.map(([kind, label]) => (
                      <th key={kind} className="pl-2 font-medium">
                        {label.split(" ").at(-1)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.refs.map(([ref, row]) => (
                    <tr key={ref}>
                      <th scope="row" className="py-2 font-normal break-all">
                        {ref}
                      </th>
                      {COLUMNS.map(([kind]) => (
                        <td key={kind} className="pl-2">
                          {row[kind]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      <p className="text-sm text-muted">
        These count actions, not people: one person on two devices counts twice, and our own testing is included. We store daily totals only,
        with no IP addresses or visitor ids.
      </p>
    </main>
  );
}
