import { z } from "zod";

/** Player event as VidLink documents it: { type: "PLAYER_EVENT", data: { event, currentTime, duration, ... } }. */
const PlayerEventMessage = z.object({
  type: z.literal("PLAYER_EVENT"),
  data: z.object({
    event: z.enum(["play", "pause", "seeked", "ended", "timeupdate"]),
    currentTime: z.number().finite().nonnegative(),
    duration: z.number().finite().nonnegative(),
    season: z.coerce.number().int().positive().optional(),
    episode: z.coerce.number().int().positive().optional(),
  }),
});

export type PlayerEvent = z.infer<typeof PlayerEventMessage>["data"];

/**
 * Turn a postMessage into a player event, or null.
 * Messages from any origin not in `allowedOrigins`, or of any other shape, are ignored.
 */
export function parsePlayerMessage(origin: string, data: unknown, allowedOrigins: readonly string[]): PlayerEvent | null {
  if (!allowedOrigins.includes(origin)) return null;
  let payload = data;
  if (typeof payload === "string") {
    try {
      payload = JSON.parse(payload);
    } catch {
      return null;
    }
  }
  const result = PlayerEventMessage.safeParse(payload);
  return result.success ? result.data.data : null;
}

/** Throttle for saving progress: always save on pause/seek/end, on timeupdate at most every `intervalMs`. */
export function shouldSaveProgress(event: PlayerEvent, now: number, lastSavedAt: number, intervalMs = 10_000): boolean {
  if (event.duration <= 0) return false;
  if (event.event !== "timeupdate") return event.event !== "play";
  return now - lastSavedAt >= intervalMs;
}
