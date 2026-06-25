import { eq } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/src/auth/auth";
import { db } from "@/src/db";
import { inferredSpeakers, people } from "@/src/db/schema";

const approveSchema = z.object({
  action: z.literal("approve-as-person"),
  familyId: z.number(),
  inferredSpeakerId: z.number(),
  displayName: z.string().min(1),
  relationshipHint: z.string().optional(),
});

const linkSchema = z.object({
  action: z.literal("link-existing-person"),
  inferredSpeakerId: z.number(),
  personId: z.number(),
});

const bodySchema = z.discriminatedUnion("action", [approveSchema, linkSchema]);

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });

  if (!session) {
    return Response.json({ error: "Sign in is required" }, { status: 401 });
  }

  const body = bodySchema.parse(await request.json());

  if (body.action === "link-existing-person") {
    await db
      .update(inferredSpeakers)
      .set({ approvedPersonId: body.personId })
      .where(eq(inferredSpeakers.id, body.inferredSpeakerId));

    return Response.json({ personId: body.personId });
  }

  const [person] = await db
    .insert(people)
    .values({
      familyId: body.familyId,
      displayName: body.displayName,
      relationshipHint: body.relationshipHint,
      isPseudonym: true,
    })
    .returning({ id: people.id });

  if (person) {
    await db
      .update(inferredSpeakers)
      .set({ approvedPersonId: person.id })
      .where(eq(inferredSpeakers.id, body.inferredSpeakerId));
  }

  return Response.json({ personId: person?.id });
}
