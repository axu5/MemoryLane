import { desc, eq } from "drizzle-orm";
import { db } from "@/src/db";
import { recordings } from "@/src/db/schema";
import { toMemoryListItem } from "@/src/server/memory";
import { requireUser } from "@/src/server/session";

export async function GET(request: Request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;

  const rows = await db
    .select()
    .from(recordings)
    .where(eq(recordings.uploadedByUserId, user.id))
    .orderBy(desc(recordings.createdAt));

  return Response.json({ memories: rows.map(toMemoryListItem) });
}
