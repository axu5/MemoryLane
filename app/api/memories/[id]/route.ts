import { and, asc, eq } from "drizzle-orm";
import { db } from "@/src/db";
import { inferredSpeakers, recordings } from "@/src/db/schema";
import { toMemoryDetail } from "@/src/server/memory";
import { requireUser } from "@/src/server/session";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;

  const id = Number((await params).id);
  if (!Number.isInteger(id)) {
    return Response.json({ error: "Invalid memory id" }, { status: 400 });
  }

  const [row] = await db
    .select()
    .from(recordings)
    .where(and(eq(recordings.id, id), eq(recordings.uploadedByUserId, user.id)));

  if (!row) {
    return Response.json({ error: "Memory not found" }, { status: 404 });
  }

  const speakers = await db
    .select()
    .from(inferredSpeakers)
    .where(eq(inferredSpeakers.recordingId, id))
    .orderBy(asc(inferredSpeakers.id));

  return Response.json({ memory: toMemoryDetail(row, speakers) });
}
