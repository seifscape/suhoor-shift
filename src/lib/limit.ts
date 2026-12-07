// shortcut: counts live in one server instance's memory, so limits are approximate; move to the database if abused.
export function limiter(perVisitor: number, perDay: number) {
  const hits = new Map<string, number[]>();
  let today = { date: "", count: 0 };
  return (request: Request) => {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
    const now = Date.now();
    const date = new Date(now).toISOString().slice(0, 10);
    if (today.date !== date) today = { date, count: 0 };
    const recent = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
    if (recent.length >= perVisitor || today.count >= perDay) return false;
    if (hits.size > 5000) hits.clear();
    hits.set(ip, [...recent, now]);
    today.count++;
    return true;
  };
}
