import { openai } from "@ai-sdk/openai";
import { streamText } from "ai";
import { requireUser } from "@/src/server/session";

export const maxDuration = 30;

export async function POST(request: Request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;

  const { transcript, narrator } = (await request.json()) as {
    transcript?: string;
    narrator?: string;
  };

  if (!transcript) {
    return Response.json({ error: "transcript is required" }, { status: 400 });
  }

  const result = streamText({
    model: openai("gpt-4o-mini"),
    system:
      "You draft warm, factual family memory articles. Never invent names, dates, or places. Mark uncertain facts as suggestions for human review.",
    prompt: `Narrator: ${narrator ?? "Unknown"}\n\nTranscript:\n${transcript}\n\nDraft a concise memory article plus suggested people, dates, places, and tags.`,
  });

  return result.toTextStreamResponse();
}
