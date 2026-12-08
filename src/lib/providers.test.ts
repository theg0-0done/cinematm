import { describe, expect, it } from "vitest";
import {
  PROVIDERS,
  availableProviders,
  buildEmbedUrl,
  parsePreferredProvider,
  startIndex,
  type MediaRef,
} from "./providers";

const movie: MediaRef = { type: "movie", tmdbId: 27205, imdbId: "tt1375666" };
const movieNoImdb: MediaRef = { type: "movie", tmdbId: 27205, imdbId: null };
const episode: MediaRef = { type: "tv", tmdbId: 1399, imdbId: "tt0944947", season: 2, episode: 5 };

describe("availableProviders", () => {
  it("no longer offers VidSrc 2", () => {
    expect(PROVIDERS.map((p) => p.id)).not.toContain("vidsrcnet");
  });

  it("offers every provider when the IMDb ID is known", () => {
    expect(availableProviders(movie).map((p) => p.id)).toEqual(PROVIDERS.map((p) => p.id));
  });

  it("drops IMDb-only providers when TMDb returned no IMDb ID", () => {
    const ids = availableProviders(movieNoImdb).map((p) => p.id);
    expect(ids).not.toContain("vaplayer");
    expect(ids.length).toBeGreaterThan(0);
  });

  it("offers nothing for a TV show without season and episode", () => {
    expect(availableProviders({ type: "tv", tmdbId: 1399, imdbId: "tt0944947" })).toEqual([]);
  });
});

describe("provider URLs", () => {
  const url = (id: string, m: MediaRef) => PROVIDERS.find((p) => p.id === id)!.build(m, {});

  it("keeps the existing VAPlayer URLs", () => {
    expect(url("vaplayer", movie)).toBe("https://vaplayer.ru/embed/movie/tt1375666?autoplay=0");
    expect(url("vaplayer", episode)).toBe("https://vaplayer.ru/embed/tv/tt0944947/2/5?autoplay=0");
  });

  it("uses the TMDb ID when there is no IMDb ID", () => {
    expect(url("vidsrcto", movieNoImdb)).toBe("https://vidsrc.to/embed/movie/27205");
    expect(url("twoembed", movieNoImdb)).toBe("https://www.2embed.cc/embed/27205");
  });

  it("puts season and episode in each provider's format", () => {
    expect(url("vidsrcto", episode)).toBe("https://vidsrc.to/embed/tv/tt0944947/2/5");
    expect(url("twoembed", episode)).toBe("https://www.2embed.cc/embedtv/tt0944947&s=2&e=5");
    expect(url("vidfast", episode)).toBe("https://vidfast.vc/tv/1399/2/5");
    expect(url("vidlink", episode)).toContain("https://vidlink.pro/tv/1399/2/5?");
  });
});

describe("buildEmbedUrl", () => {
  it("passes resume time and the next source as fallback to VidLink", () => {
    const list = availableProviders(movie);
    const i = list.findIndex((p) => p.id === "vidlink");
    const u = new URL(buildEmbedUrl(list, i, movie, 754.8)!);
    expect(u.searchParams.get("startAt")).toBe("754");
    // VidLink is last, so it falls back to the first source.
    expect(u.searchParams.get("fallback_url")).toBe(list[0].build(movie, {}));
  });

  it("returns null for an index outside the list", () => {
    expect(buildEmbedUrl([], 0, movie)).toBeNull();
  });
});

describe("preferred source", () => {
  it("accepts only known provider IDs", () => {
    expect(parsePreferredProvider("vidlink")).toBe("vidlink");
    expect(parsePreferredProvider("evil.example")).toBeNull();
    expect(parsePreferredProvider(null)).toBeNull();
  });

  it("starts at the saved source when it can play this title, else the first", () => {
    const list = availableProviders(movieNoImdb);
    expect(startIndex(list, "vidlink")).toBe(list.findIndex((p) => p.id === "vidlink"));
    expect(startIndex(list, "vaplayer")).toBe(0);
    expect(startIndex(list, null)).toBe(0);
  });
});
