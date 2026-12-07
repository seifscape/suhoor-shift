import { database } from "@/lib/db";
import { deletePlan } from "@/lib/store";

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const token = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  try {
    const query = await database();
    if (!query) return new Response(null, { status: 503 });
    const deleted = await deletePlan(query, (await params).id, token);
    return new Response(null, { status: deleted ? 204 : 404 });
  } catch (error) {
    console.error("deleting a plan failed:", error instanceof Error ? error.message : error);
    return new Response(null, { status: 500 });
  }
}
