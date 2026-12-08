import { z } from "zod";

/** A saved title: just enough to fetch it again from TMDb. */
export const MediaKeySchema = z.object({
  id: z.number().int(),
  media_type: z.enum(["movie", "tv"]),
});
export type MediaKey = z.infer<typeof MediaKeySchema>;

export const WATCHLIST_KEY = "cinematm.watchlist";
export const WATCHED_KEY = "cinematm.watched";

/** Parse a stored list, keeping only valid, unique entries. */
export function parseMediaList(raw: string | null): MediaKey[] {
  if (!raw) return [];
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return [];
  }
  return Array.isArray(json) ? toMediaKeys(json) : [];
}

/** Reduce any list of title-like objects to unique { id, media_type } pairs (cards push whole TMDb objects). */
export function toMediaKeys(list: readonly unknown[]): MediaKey[] {
  const seen = new Set<string>();
  const out: MediaKey[] = [];
  for (const item of list) {
    const r = MediaKeySchema.safeParse(item);
    if (!r.success) continue;
    const key = `${r.data.media_type}:${r.data.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ id: r.data.id, media_type: r.data.media_type });
  }
  return out;
}

export function hasMediaKey(list: readonly MediaKey[], key: MediaKey): boolean {
  return list.some((m) => m.id === key.id && m.media_type === key.media_type);
}

/** Add the title if missing, remove it if present. */
export function toggleMediaKey(list: readonly MediaKey[], key: MediaKey): MediaKey[] {
  return hasMediaKey(list, key)
    ? list.filter((m) => !(m.id === key.id && m.media_type === key.media_type))
    : [...list, { id: key.id, media_type: key.media_type }];
}
