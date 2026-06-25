import type { InferSelectModel } from "drizzle-orm";
import type { inferredSpeakers, recordings } from "@/src/db/schema";
import type { MemoryDetail, MemoryListItem, MemorySpeaker } from "@/src/types/memory";

type RecordingRow = InferSelectModel<typeof recordings>;
type InferredSpeakerRow = InferSelectModel<typeof inferredSpeakers>;

/** The shape we read out of recordings.analysisJson (a subset of the AI analysis schema). */
interface AnalysisJson {
  conversationalTranscript?: string;
  peopleMentioned?: { name?: string }[];
  dates?: string[];
  places?: string[];
  themes?: string[];
  reviewNotes?: string[];
}

function toEpochSeconds(value: Date | number): number {
  return value instanceof Date ? Math.floor(value.getTime() / 1000) : value;
}

function analysisOf(row: RecordingRow): AnalysisJson {
  const value = row.analysisJson;
  return value && typeof value === "object" ? (value as AnalysisJson) : {};
}

export function toMemoryListItem(row: RecordingRow): MemoryListItem {
  const analysis = analysisOf(row);
  return {
    id: row.id,
    title: row.suggestedTitle?.trim() || row.fileName,
    summary: row.summary ?? "",
    status: row.status,
    date: analysis.dates?.[0] ?? "Unknown date",
    themes: analysis.themes ?? [],
    people: (analysis.peopleMentioned ?? []).map((p) => p.name).filter((n): n is string => Boolean(n)),
    places: analysis.places ?? [],
    createdAt: toEpochSeconds(row.createdAt),
  };
}

export function toMemoryDetail(row: RecordingRow, speakers: InferredSpeakerRow[]): MemoryDetail {
  const analysis = analysisOf(row);
  return {
    ...toMemoryListItem(row),
    article: row.articleDraft ?? "",
    transcript: row.transcript ?? "",
    conversationalTranscript: analysis.conversationalTranscript ?? row.transcript ?? "",
    reviewNotes: analysis.reviewNotes ?? [],
    speakers: speakers.map(toMemorySpeaker),
  };
}

function toMemorySpeaker(row: InferredSpeakerRow): MemorySpeaker {
  const evidence = Array.isArray(row.evidenceJson) ? (row.evidenceJson as string[]) : [];
  return {
    id: row.id,
    label: row.speakerLabel,
    possibleName: row.possiblePersonName ?? null,
    confidence: row.confidence,
    approvedPersonId: row.approvedPersonId ?? null,
    evidence,
  };
}
