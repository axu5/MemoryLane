export type MemoryStatus = "uploaded" | "transcribing" | "analyzed" | "needs_review" | "failed";

export interface MemorySpeaker {
  id: number;
  label: string;
  possibleName: string | null;
  confidence: "low" | "medium" | "high";
  approvedPersonId: number | null;
  evidence: string[];
}

export interface MemoryListItem {
  id: number;
  title: string;
  summary: string;
  status: MemoryStatus;
  date: string;
  themes: string[];
  people: string[];
  places: string[];
  createdAt: number;
}

export interface MemoryDetail extends MemoryListItem {
  article: string;
  transcript: string;
  conversationalTranscript: string;
  reviewNotes: string[];
  speakers: MemorySpeaker[];
}
