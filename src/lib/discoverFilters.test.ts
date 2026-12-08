import { describe, expect, it } from "vitest";
import { buildTmdbUrl, hasActiveFilters, parseFilters, releaseRange, withFilters } from "./discoverFilters";

const BASE = "https://api.themoviedb.org/3";
const params = (s: string) => new URLSearchParams(s);

describe("parseFilters", () => {
  it("reads filters from the URL, including old genre and keyword links", () => {
    const f = parseFilters(params("genre_id=28&genre_name=Action&lang=fr&sort=vote_average.desc&release=2010s&rating=7&with_keywords=9715"));
    expect(f).toMatchObject({ genre: 28, genreName: "Action", lang: "fr", sort: "vote_average.desc", release: "2010s", rating: "7", keyword: 9715 });
  });

  it("falls back to defaults for junk values", () => {
    const f = parseFilters(params("genre_id=abc&lang=english&sort=evil&release=1700s&rating=11&q=%20%20"));
    expect(f).toMatchObject({ genre: undefined, lang: undefined, sort: "popularity.desc", release: "", rating: "", q: undefined });
    expect(hasActiveFilters(f)).toBe(false);
  });
});

describe("withFilters", () => {
  it("sets values and drops empty or default ones", () => {
    const next = withFilters(params("genre_id=28&sort=vote_average.desc"), { genre: undefined, sort: "popularity.desc", rating: "8" });
    expect(next.toString()).toBe("rating=8");
  });
});

describe("releaseRange", () => {
  it("maps years, decades and 'older'", () => {
    expect(releaseRange("2025")).toEqual({ from: "2025-01-01", to: "2025-12-31" });
    expect(releaseRange("1990s")).toEqual({ from: "1990-01-01", to: "1999-12-31" });
    expect(releaseRange("older")).toEqual({ to: "1989-12-31" });
    expect(releaseRange("")).toEqual({});
  });
});

describe("buildTmdbUrl", () => {
  it("builds a discover query from filters", () => {
    const f = parseFilters(params("genre_id=28&rating=8&release=2020s&sort=primary_release_date.desc"));
    const u = new URL(buildTmdbUrl(BASE, "KEY", "tv", f, 2, undefined));
    expect(u.pathname).toBe("/3/discover/tv");
    expect(u.searchParams.get("sort_by")).toBe("first_air_date.desc");
    expect(u.searchParams.get("with_genres")).toBe("28");
    expect(u.searchParams.get("vote_average.gte")).toBe("8");
    expect(u.searchParams.get("vote_count.gte")).toBe("200");
    expect(u.searchParams.get("first_air_date.gte")).toBe("2020-01-01");
    expect(u.searchParams.get("page")).toBe("2");
  });

  it("uses search when there's a query, and category endpoints otherwise", () => {
    const search = new URL(buildTmdbUrl(BASE, "KEY", "movie", parseFilters(params("q=dune&genre_id=28")), 1, undefined));
    expect(search.pathname).toBe("/3/search/movie");
    expect(search.searchParams.get("query")).toBe("dune");
    expect(search.searchParams.has("with_genres")).toBe(false);

    const top = new URL(buildTmdbUrl(BASE, "KEY", "movie", parseFilters(params("")), 1, "top-rated"));
    expect(top.pathname).toBe("/3/movie/top_rated");
  });
});
