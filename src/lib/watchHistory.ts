import { z } from "zod";

export const WatchEntrySchema = z.object({
  id: z.number().int(),
  title: z.string(),
  poster_path: z.string().nullish(),
  backdrop_path: z.string().nullish(),
  media_type: z.enum(["movie", "tv"]),
  season: z.number().int().positive().optional(),
  episode: z.number().int().positive().optional(),
  progress: z
    .object({ currentTime: z.number().nonnegative(), duration: z.number().positive() })
    .optional(),
  updatedAt: z.number().optional(),
});

export type WatchEntry = z.infer<typeof WatchEntrySchema>;
export type WatchPatch = Pick<WatchEntry, "season" | "episode" | "progress">;

export const HISTORY_KEY = "recentlyWatched";
export const HISTORY_LIMIT = 10;

/** Parse stored history, keeping only valid entries (old or hand-edited data never crashes the app). */
export function parseHistory(raw: string | null): WatchEntry[] {
  if (!raw) return [];
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(json)) return [];
  return json.flatMap((item) => {
    const r = WatchEntrySchema.safeParse(item);
    return r.success ? [r.data] : [];
  });
}

/** A page visit: move the title to the front, keeping its saved episode and progress. */
export function recordVisit(list: readonly WatchEntry[], item: WatchEntry, now = Date.now()): WatchEntry[] {
  const existing = list.find((e) => e.id === item.id && e.media_type === item.media_type);
  const merged: WatchEntry = {
    ...item,
    season: existing?.season ?? item.season,
    episode: existing?.episode ?? item.episode,
    progress: existing?.progress ?? item.progress,
    updatedAt: now,
  };
  return [merged, ...list.filter((e) => e !== existing)].slice(0, HISTORY_LIMIT);
}

/**
 * Save which episode is playing and how far in.
 * Changing episode without a time clears the old episode's progress. Unknown titles are left alone.
 */
export function recordProgress(
  list: readonly WatchEntry[],
  id: number,
  mediaType: WatchEntry["media_type"],
  patch: WatchPatch,
  now = Date.now(),
): WatchEntry[] {
  const existing = list.find((e) => e.id === id && e.media_type === mediaType);
  if (!existing) return [...list];
  const episodeChanged =
    (patch.season !== undefined && patch.season !== existing.season) ||
    (patch.episode !== undefined && patch.episode !== existing.episode);
  const updated: WatchEntry = {
    ...existing,
    season: patch.season ?? existing.season,
    episode: patch.episode ?? existing.episode,
    progress: patch.progress ?? (episodeChanged ? undefined : existing.progress),
    updatedAt: now,
  };
  return [updated, ...list.filter((e) => e !== existing)];
}

/** Take a title out of Continue Watching. */
export function removeEntry(list: readonly WatchEntry[], id: number, mediaType: WatchEntry["media_type"]): WatchEntry[] {
  return list.filter((e) => !(e.id === id && e.media_type === mediaType));
}

/** Label for a Resume button, e.g. "S1 · E5 · 12 min left", or null when there's nothing to resume. */
export function resumeLabel(entry: WatchEntry | undefined): string | null {
  if (!entry) return null;
  const parts: string[] = [];
  if (entry.media_type === "tv" && entry.season && entry.episode) parts.push(`S${entry.season} · E${entry.episode}`);
  if (entry.progress) {
    const left = Math.round((entry.progress.duration - entry.progress.currentTime) / 60);
    if (left > 0 && (progressFraction(entry) ?? 0) <= 0.95) parts.push(`${left} min left`);
  }
  return parts.length ? parts.join(" · ") : null;
}

/** 0–1 share watched, or null when unknown. */
export function progressFraction(entry: Pick<WatchEntry, "progress">): number | null {
  if (!entry.progress) return null;
  return Math.min(1, Math.max(0, entry.progress.currentTime / entry.progress.duration));
}

/** Seconds to resume at for this episode: skips the first 30s and anything almost finished. */
export function resumeAt(entry: WatchEntry | undefined, season?: number, episode?: number): number | undefined {
  if (!entry?.progress) return undefined;
  if (entry.media_type === "tv" && (entry.season !== season || entry.episode !== episode)) return undefined;
  const { currentTime } = entry.progress;
  const fraction = progressFraction(entry) ?? 0;
  if (currentTime < 30 || fraction > 0.95) return undefined;
  return Math.floor(currentTime);
}
