import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { database } from "@/lib/db";
import { loadPlan } from "@/lib/store";
import { PlanView } from "../../plan/plan-view";

// Shared plans are personal: keep them out of search engines.
export const metadata: Metadata = { title: "A Ramadan day · Suhoor Shift", robots: { index: false, follow: false } };

export const instant = false; // read from the database on each request

export default async function SharedPlan({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const query = await database();
  const input = query && (await loadPlan(query, id));
  if (!input) notFound();
  return <PlanView shared={{ id, input }} />;
}
