import { database } from "@/lib/db";
import { limiter } from "@/lib/limit";
import { decodePlan, encodePlan } from "@/lib/link";
import { cleanRef, count, savePlan } from "@/lib/store";

const allowed = limiter(10, 500);

export async function POST(request: Request) {
  if (!allowed(request)) return Response.json({ error: "Too many links just now. Try again later." }, { status: 429 });
  const text = await request.text();
  if (text.length > 8000) return Response.json({ error: "That plan is too large to share." }, { status: 413 });

  let body: { input?: unknown; ref?: unknown };
  try {
    body = JSON.parse(text);
  } catch {
    return Response.json({ error: "Not a plan." }, { status: 400 });
  }
  // Same checks as a link; unknown fields are dropped.
  const input = body?.input ? decodePlan(encodePlan(body.input as Parameters<typeof encodePlan>[0])) : null;
  if (!input) return Response.json({ error: "Not a plan." }, { status: 400 });

  try {
    const query = await database();
    if (!query) return Response.json({ error: "no-database" }, { status: 503 });
    const saved = await savePlan(query, input);
    await count(query, "share", cleanRef(body.ref)).catch(() => {});
    return Response.json(saved, { status: 201 });
  } catch (error) {
    console.error("saving a plan failed:", error instanceof Error ? error.message : error);
    return Response.json({ error: "Couldn’t save the link. Try again." }, { status: 500 });
  }
}
