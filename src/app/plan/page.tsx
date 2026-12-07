import type { Metadata } from "next";
import { PlanView } from "./plan-view";

export const metadata: Metadata = { title: "Your Ramadan day · Suhoor Shift" };

export default function PlanPage() {
  return <PlanView />;
}
