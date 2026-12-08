import { describe, expect, it } from "vitest";
import { hasMediaKey, parseMediaList, toMediaKeys, toggleMediaKey } from "./library";
import { nextEpisode } from "./episodes";

describe("saved lists", () => {
  it("keeps only valid, unique titles and strips extra fields", () => {
    const raw = JSON.stringify([
      { id: 1, media_type: "movie", title: "A", poster_path: "/a.jpg" },
      { id: 1, media_type: "movie" },
      { id: 1, media_type: "tv" },
      { id: "2", media_type: "movie" },
      { id: 3, media_type: "person" },
    ]);
    expect(parseMediaList(raw)).toEqual([
      { id: 1, media_type: "movie" },
      { id: 1, media_type: "tv" },
    ]);
  });

  it("survives missing or corrupt storage", () => {
    expect(parseMediaList(null)).toEqual([]);
    expect(parseMediaList("nope")).toEqual([]);
    expect(parseMediaList('{"id":1}')).toEqual([]);
  });

  it("toggles a title in and out", () => {
    const key = { id: 5, media_type: "tv" as const };
    const added = toggleMediaKey([], key);
    expect(hasMediaKey(added, key)).toBe(true);
    expect(toggleMediaKey(added, key)).toEqual([]);
  });

  it("tells a movie and a show with the same ID apart", () => {
    const list = toMediaKeys([{ id: 9, media_type: "movie" }]);
    expect(hasMediaKey(list, { id: 9, media_type: "tv" })).toBe(false);
  });
});

describe("nextEpisode", () => {
  it("goes to the next episode in the season", () => {
    expect(nextEpisode({ season: 1, episode: 3 }, 10, 2)).toEqual({ season: 1, episode: 4 });
  });

  it("rolls over to the next season", () => {
    expect(nextEpisode({ season: 1, episode: 10 }, 10, 2)).toEqual({ season: 2, episode: 1 });
  });

  it("stops after the final episode or when the season length is unknown", () => {
    expect(nextEpisode({ season: 2, episode: 8 }, 8, 2)).toBeNull();
    expect(nextEpisode({ season: 1, episode: 1 }, undefined, 2)).toBeNull();
  });
});
