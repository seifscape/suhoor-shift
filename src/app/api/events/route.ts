import { database } from "@/lib/db";
import { limiter } from "@/lib/limit";
import { cleanRef, count, type EventKind } from "@/lib/store";

const allowed = limiter(40, 5000);
// "share" is counted by the server when a link is saved.
const FROM_BROWSER: EventKind[] = ["visit", "plan", "shared_view"];

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!FROM_BROWSER.includes(body?.kind) || !allowed(request)) return new Response(null, { status: 204 });
  try {
    const query = await database();
    if (query) await count(query, body.kind, cleanRef(body.ref));
  } catch (error) {
    console.error("counting failed:", error instanceof Error ? error.message : error);
  }
  return new Response(null, { status: 204 });
}
