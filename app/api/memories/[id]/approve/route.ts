import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/src/db";
import { recordings } from "@/src/db/schema";
import { requireUser } from "@/src/server/session";

const bodySchema = z.object({ title: z.string().min(1).optional() });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;

  const id = Number((await params).id);
  if (!Number.isInteger(id)) {
    return Response.json({ error: "Invalid memory id" }, { status: 400 });
  }

  const body = bodySchema.parse(await request.json().catch(() => ({})));

  const [updated] = await db
    .update(recordings)
    .set({
      status: "analyzed",
      ...(body.title ? { suggestedTitle: body.title } : {}),
      updatedAt: new Date(),
    })
    .where(and(eq(recordings.id, id), eq(recordings.uploadedByUserId, user.id)))
    .returning({ id: recordings.id });

  if (!updated) {
    return Response.json({ error: "Memory not found" }, { status: 404 });
  }

  return Response.json({ id: updated.id, status: "analyzed" });
}
