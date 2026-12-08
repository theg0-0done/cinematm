import { describe, expect, it } from "vitest";
import { HISTORY_LIMIT, parseHistory, progressFraction, recordProgress, recordVisit, resumeAt, type WatchEntry } from "./watchHistory";

const show: WatchEntry = { id: 1399, title: "Show", poster_path: "/p.jpg", backdrop_path: null, media_type: "tv" };
const film: WatchEntry = { id: 27205, title: "Film", poster_path: "/f.jpg", media_type: "movie" };

describe("parseHistory", () => {
  it("keeps valid entries and drops broken ones", () => {
    const raw = JSON.stringify([show, { id: "x" }, film, null]);
    expect(parseHistory(raw).map((e) => e.id)).toEqual([1399, 27205]);
  });

  it("returns [] for missing or corrupt storage", () => {
    expect(parseHistory(null)).toEqual([]);
    expect(parseHistory("{not json")).toEqual([]);
    expect(parseHistory('{"a":1}')).toEqual([]);
  });

  it("reads entries saved by the old format (no episode or progress)", () => {
    const old = [{ id: 5, title: "Old", poster_path: "/o.jpg", backdrop_path: "/b.jpg", media_type: "movie" }];
    expect(parseHistory(JSON.stringify(old))).toHaveLength(1);
  });
});

describe("recordVisit", () => {
  it("moves a revisited title to the front and keeps its episode and progress", () => {
    let list = recordVisit([], show, 1);
    list = recordProgress(list, 1399, "tv", { season: 2, episode: 4, progress: { currentTime: 100, duration: 2000 } }, 2);
    list = recordVisit(list, film, 3);
    list = recordVisit(list, show, 4);
    expect(list.map((e) => e.id)).toEqual([1399, 27205]);
    expect(list[0]).toMatchObject({ season: 2, episode: 4, progress: { currentTime: 100 } });
  });

  it("caps the list", () => {
    let list: WatchEntry[] = [];
    for (let i = 0; i < HISTORY_LIMIT + 5; i++) list = recordVisit(list, { ...film, id: i });
    expect(list).toHaveLength(HISTORY_LIMIT);
    expect(list[0].id).toBe(HISTORY_LIMIT + 4);
  });

  it("keeps a movie and a show that share a TMDb ID apart", () => {
    const list = recordVisit(recordVisit([], { ...show, id: 7 }), { ...film, id: 7 });
    expect(list).toHaveLength(2);
  });
});

describe("recordProgress", () => {
  it("clears old progress when the episode changes without a time", () => {
    let list = recordVisit([], show);
    list = recordProgress(list, 1399, "tv", { season: 1, episode: 1, progress: { currentTime: 500, duration: 2000 } });
    list = recordProgress(list, 1399, "tv", { season: 1, episode: 2 });
    expect(list[0].episode).toBe(2);
    expect(list[0].progress).toBeUndefined();
  });

  it("ignores titles that were never visited", () => {
    expect(recordProgress([film], 999, "tv", { season: 1 })).toEqual([film]);
  });
});

describe("resume", () => {
  const watching = (currentTime: number, extra: Partial<WatchEntry> = {}): WatchEntry => ({
    ...show,
    season: 1,
    episode: 3,
    progress: { currentTime, duration: 3000 },
    ...extra,
  });

  it("resumes the saved episode only", () => {
    expect(resumeAt(watching(600.7), 1, 3)).toBe(600);
    expect(resumeAt(watching(600), 1, 4)).toBeUndefined();
  });

  it("skips the first 30 seconds and finished episodes", () => {
    expect(resumeAt(watching(10), 1, 3)).toBeUndefined();
    expect(resumeAt(watching(2900), 1, 3)).toBeUndefined();
  });

  it("resumes movies without season/episode", () => {
    expect(resumeAt({ ...film, progress: { currentTime: 400, duration: 6000 } })).toBe(400);
    expect(resumeAt(undefined)).toBeUndefined();
  });

  it("reports the share watched", () => {
    expect(progressFraction(watching(1500))).toBe(0.5);
    expect(progressFraction(film)).toBeNull();
  });
});

describe("Continue Watching extras", () => {
  it("removes a title", async () => {
    const { removeEntry } = await import("./watchHistory");
    expect(removeEntry([show, film], 1399, "tv")).toEqual([film]);
  });

  it("labels what to resume", async () => {
    const { resumeLabel } = await import("./watchHistory");
    expect(resumeLabel({ ...show, season: 1, episode: 5, progress: { currentTime: 600, duration: 1320 } })).toBe("S1 · E5 · 12 min left");
    expect(resumeLabel({ ...film, progress: { currentTime: 5990, duration: 6000 } })).toBeNull();
    expect(resumeLabel(film)).toBeNull();
    expect(resumeLabel(undefined)).toBeNull();
  });
});
