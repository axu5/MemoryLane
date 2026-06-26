import { openai as aiOpenAI } from "@ai-sdk/openai";
import { generateObject } from "ai";
import OpenAI from "openai";
import { z } from "zod";
import { auth } from "@/src/auth/auth";
import { db } from "@/src/db";
import { inferredSpeakers, recordings, transcriptTurns } from "@/src/db/schema";

export const maxDuration = 120;

const knownPersonSchema = z.object({
  name: z.string(),
  relationship: z.string().optional(),
  notes: z.string().optional(),
});

const identitySchema = z.object({
  displayName: z.string().describe("A real known person name, or a playful pseudonym if identity is uncertain."),
  isPseudonym: z.boolean(),
  relationshipHint: z.string().nullable().describe("Example: grandfather of Aleksanteri Aho, aunt of Maya, family friend. Use null if unknown."),
  confidence: z.enum(["low", "medium", "high"]),
  reason: z.string(),
});

const analysisSchema = z.object({
  transcript: z.string(),
  conversationalTranscript: z.string().describe("Formatted transcript using speaker display names, one turn per paragraph."),
  speakers: z.array(
    z.object({
      label: z.string().describe("Person 1, Person 2, etc."),
      evidence: z.array(z.string()),
      suggestedIdentity: identitySchema,
      possibleExistingLinks: z.array(identitySchema),
    }),
  ),
  speakerTurns: z.array(
    z.object({
      speaker: z.string(),
      text: z.string(),
      confidence: z.enum(["low", "medium", "high"]),
    }),
  ),
  peopleMentioned: z.array(
    z.object({
      name: z.string(),
      relationshipOrRole: z.string().nullable(),
      isPseudonym: z.boolean(),
      needsConfirmation: z.boolean(),
    }),
  ),
  dates: z.array(z.string()),
  places: z.array(z.string()),
  themes: z.array(z.string()),
  suggestedTitle: z.string(),
  summary: z.string(),
  articleDraft: z.string(),
  reviewNotes: z.array(z.string()),
});

export async function POST(request: Request) {
  try {
    return await handleProcess(request);
  } catch (error) {
    // Surface a real, actionable message instead of letting Next.js return a
    // bare 500 with no body (which the client renders as a useless generic error).
    console.error("[audio/process] failed", error);
    const message = error instanceof Error ? error.message : "Could not process this audio";
    return Response.json({ error: message }, { status: 500 });
  }
}

async function handleProcess(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });

  if (!session) {
    return Response.json({ error: "Google sign-in is required before uploading audio" }, { status: 401 });
  }

  if (!process.env.OPENAI_API_KEY) {
    return Response.json({ error: "Audio transcription is not configured (missing OPENAI_API_KEY)" }, { status: 503 });
  }

  const formData = await request.formData();
  const audio = formData.get("audio");

  if (!(audio instanceof File)) {
    return Response.json({ error: "audio file is required" }, { status: 400 });
  }

  if (audio.size === 0) {
    return Response.json({ error: "The recording was empty. Please try recording again." }, { status: 400 });
  }

  const knownPeopleValue = formData.get("knownPeople");
  const knownPeople = parseKnownPeople(knownPeopleValue);

  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const transcription = await openai.audio.transcriptions.create({
    file: audio,
    model: "gpt-4o-transcribe",
    response_format: "text",
  });

  const transcript = typeof transcription === "string" ? transcription : String(transcription);

  const { object } = await generateObject({
    model: aiOpenAI("gpt-4o-mini"),
    schema: analysisSchema,
    system:
      "You analyze family oral-history transcripts for a student project. You do not have speaker diarization or voiceprints. Infer speakers only from conversational context, names, relationship clues, and the provided family tree context. Never claim biometric voice identification. If a speaker identity cannot be accurately determined from the family tree context, create a warm playful pseudonym that includes an adjective and relationship hint, for example 'Energetic person (grandfather of Aleksanteri Aho)' or 'Gentle storyteller (family friend)'. These pseudonyms are temporary review labels. The user may approve them as family-tree people or link them to existing people later.",
    prompt: `Signed-in user: ${session.user.email}

Known family tree people:
${JSON.stringify(knownPeople, null, 2)}

Raw transcript:
${transcript}

Return a structured Memory Lane draft.

Formatting rules:
- Convert the raw transcript into conversationalTranscript with one turn per paragraph.
- Use Person 1, Person 2, etc. internally for speakerTurns when uncertain.
- For each speaker, set suggestedIdentity to either a known family-tree person or a playful pseudonym.
- Include possibleExistingLinks only when there is evidence that a pseudonym might map to an existing family-tree person.
- If identity is uncertain, prefer pseudonyms over pretending certainty.
- Put a review note explaining that speaker separation is contextual, not voice-based.`,
  });

  const [recording] = await db
    .insert(recordings)
    .values({
      uploadedByUserId: session.user.id,
      fileName: audio.name,
      mimeType: audio.type,
      status: "needs_review",
      transcript,
      suggestedTitle: object.suggestedTitle,
      summary: object.summary,
      articleDraft: object.articleDraft,
      analysisJson: object,
    })
    .returning({ id: recordings.id });

  if (recording) {
    if (object.speakerTurns.length > 0) {
      await db.insert(transcriptTurns).values(
        object.speakerTurns.map((turn, index) => ({
          recordingId: recording.id,
          speakerLabel: turn.speaker,
          text: turn.text,
          confidence: turn.confidence,
          position: index,
        })),
      );
    }

    const speakerRows: Array<{
      recordingId: number;
      speakerLabel: string;
      possiblePersonName?: string;
      confidence: "low" | "medium" | "high";
      evidenceJson: string[];
    }> = [];

    for (const speaker of object.speakers) {
      speakerRows.push({
        recordingId: recording.id,
        speakerLabel: speaker.label,
        possiblePersonName: speaker.suggestedIdentity.displayName,
        confidence: speaker.suggestedIdentity.confidence,
        evidenceJson: [
          ...speaker.evidence,
          speaker.suggestedIdentity.reason,
          speaker.suggestedIdentity.isPseudonym ? "Temporary pseudonym pending review" : "Known person candidate",
        ],
      });
    }

    if (speakerRows.length > 0) {
      await db.insert(inferredSpeakers).values(speakerRows);
    }
  }

  return Response.json({
    recordingId: recording?.id,
    audio: {
      name: audio.name,
      type: audio.type,
      size: audio.size,
    },
    ...object,
    transcript,
  });
}

function parseKnownPeople(value: FormDataEntryValue | null) {
  if (typeof value !== "string") {
    return [];
  }

  try {
    return z.array(knownPersonSchema).parse(JSON.parse(value));
  } catch {
    return [];
  }
}
