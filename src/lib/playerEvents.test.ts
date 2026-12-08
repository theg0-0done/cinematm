import { describe, expect, it } from "vitest";
import { parsePlayerMessage, shouldSaveProgress, type PlayerEvent } from "./playerEvents";

const ORIGINS = ["https://vidlink.pro"];
const msg = (data: Partial<PlayerEvent> = {}) => ({
  type: "PLAYER_EVENT",
  data: { event: "timeupdate", currentTime: 120, duration: 3000, ...data },
});

describe("parsePlayerMessage", () => {
  it("reads a VidLink player event", () => {
    expect(parsePlayerMessage("https://vidlink.pro", msg({ season: 1, episode: 3 }), ORIGINS)).toEqual({
      event: "timeupdate",
      currentTime: 120,
      duration: 3000,
      season: 1,
      episode: 3,
    });
  });

  it("ignores messages from other origins", () => {
    expect(parsePlayerMessage("https://evil.example", msg(), ORIGINS)).toBeNull();
  });

  it("ignores other message shapes and bad values", () => {
    expect(parsePlayerMessage("https://vidlink.pro", { type: "MEDIA_DATA", data: {} }, ORIGINS)).toBeNull();
    expect(parsePlayerMessage("https://vidlink.pro", msg({ currentTime: -5 }), ORIGINS)).toBeNull();
    expect(parsePlayerMessage("https://vidlink.pro", "not json", ORIGINS)).toBeNull();
  });

  it("accepts the same event sent as a JSON string", () => {
    expect(parsePlayerMessage("https://vidlink.pro", JSON.stringify(msg()), ORIGINS)?.currentTime).toBe(120);
  });
});

describe("shouldSaveProgress", () => {
  const ev = (event: PlayerEvent["event"], duration = 3000): PlayerEvent => ({ event, currentTime: 60, duration });

  it("saves pause, seek and end right away", () => {
    expect(shouldSaveProgress(ev("pause"), 1000, 999)).toBe(true);
    expect(shouldSaveProgress(ev("seeked"), 1000, 999)).toBe(true);
    expect(shouldSaveProgress(ev("ended"), 1000, 999)).toBe(true);
  });

  it("throttles timeupdate and skips play", () => {
    expect(shouldSaveProgress(ev("timeupdate"), 5_000, 0)).toBe(false);
    expect(shouldSaveProgress(ev("timeupdate"), 10_000, 0)).toBe(true);
    expect(shouldSaveProgress(ev("play"), 50_000, 0)).toBe(false);
  });

  it("never saves without a duration", () => {
    expect(shouldSaveProgress(ev("pause", 0), 1000, 0)).toBe(false);
  });
});
