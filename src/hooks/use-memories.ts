"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { MemoryDetail, MemoryListItem } from "@/src/types/memory";

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? "Request failed");
  }
  return res.json() as Promise<T>;
}

export function useMemories() {
  return useQuery({
    queryKey: ["memories"],
    queryFn: () => getJson<{ memories: MemoryListItem[] }>("/api/memories").then((d) => d.memories),
  });
}

export function useMemory(id: number | null) {
  return useQuery({
    queryKey: ["memory", id],
    enabled: id != null,
    queryFn: () => getJson<{ memory: MemoryDetail }>(`/api/memories/${id}`).then((d) => d.memory),
  });
}

export function useApproveMemory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, title }: { id: number; title?: string }) => {
      const res = await fetch(`/api/memories/${id}/approve`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title }),
      });
      if (!res.ok) throw new Error("Could not save this memory");
      return res.json() as Promise<{ id: number; status: string }>;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["memories"] });
      queryClient.invalidateQueries({ queryKey: ["memory", variables.id] });
    },
  });
}

// OpenAI's transcription endpoint infers the audio format from the filename
// extension, so the extension must match the bytes we actually recorded.
// Browsers differ: Chrome records audio/webm, Safari/iOS records audio/mp4.
const MIME_EXTENSIONS: Record<string, string> = {
  "audio/webm": "webm",
  "audio/ogg": "ogg",
  "audio/mp4": "mp4",
  "audio/mpeg": "mp3",
  "audio/mpga": "mp3",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
};

function extensionForType(type: string): string {
  // Strip codec params, e.g. "audio/webm;codecs=opus" -> "audio/webm".
  const base = type.split(";")[0].trim().toLowerCase();
  return MIME_EXTENSIONS[base] ?? "webm";
}

/** Uploads a recorded blob or picked file to the AI ingest pipeline. */
export function useIngestAudio() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: File | Blob) => {
      const type = input.type || "audio/webm";
      const file =
        input instanceof File
          ? input
          : new File([input], `recording-${Date.now()}.${extensionForType(type)}`, { type });

      const formData = new FormData();
      formData.append("audio", file);
      formData.append("knownPeople", "[]");

      const res = await fetch("/api/audio/process", { method: "POST", body: formData });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? "Could not process this audio");
      }
      return res.json() as Promise<{ recordingId: number }>;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["memories"] }),
  });
}

export interface PersonAggregate {
  name: string;
  count: number;
  memories: { id: number; title: string }[];
}

export function aggregatePeople(memories: MemoryListItem[]): PersonAggregate[] {
  const map = new Map<string, PersonAggregate>();
  for (const memory of memories) {
    for (const rawName of memory.people) {
      const name = rawName.trim();
      if (!name) continue;
      const entry = map.get(name) ?? { name, count: 0, memories: [] };
      entry.count += 1;
      entry.memories.push({ id: memory.id, title: memory.title });
      map.set(name, entry);
    }
  }
  return [...map.values()].sort((a, b) => b.count - a.count);
}

export interface ThemeAggregate {
  name: string;
  count: number;
  memories: { id: number; title: string }[];
}

export function aggregateThemes(memories: MemoryListItem[]): ThemeAggregate[] {
  const map = new Map<string, ThemeAggregate>();
  for (const memory of memories) {
    for (const rawTheme of memory.themes) {
      const name = rawTheme.trim();
      if (!name) continue;
      const entry = map.get(name) ?? { name, count: 0, memories: [] };
      entry.count += 1;
      entry.memories.push({ id: memory.id, title: memory.title });
      map.set(name, entry);
    }
  }
  return [...map.values()].sort((a, b) => b.count - a.count);
}
