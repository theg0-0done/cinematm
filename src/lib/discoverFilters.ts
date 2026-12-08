import { z } from "zod";

/** Browse filters, kept in the URL so links, refresh and the Back button keep them. */
export const SORT_OPTIONS = [
  { value: "popularity.desc", label: "Most popular" },
  { value: "vote_average.desc", label: "Highest rated" },
  { value: "primary_release_date.desc", label: "Newest first" },
  { value: "primary_release_date.asc", label: "Oldest first" },
  { value: "revenue.desc", label: "Highest revenue" },
] as const;
export type SortValue = (typeof SORT_OPTIONS)[number]["value"];
const SORT_VALUES = SORT_OPTIONS.map((o) => o.value) as [SortValue, ...SortValue[]];
export const DEFAULT_SORT: SortValue = "popularity.desc";

export const RELEASE_OPTIONS = [
  { value: "", label: "Any year" },
  { value: "2026", label: "2026" },
  { value: "2025", label: "2025" },
  { value: "2020s", label: "2020s" },
  { value: "2010s", label: "2010s" },
  { value: "2000s", label: "2000s" },
  { value: "1990s", label: "1990s" },
  { value: "older", label: "Before 1990" },
] as const;

export const RATING_OPTIONS = [
  { value: "", label: "Any rating" },
  { value: "6", label: "6+ ★" },
  { value: "7", label: "7+ ★" },
  { value: "8", label: "8+ ★" },
] as const;

const optionalString = z.string().trim().min(1).optional().catch(undefined);
const optionalId = z.coerce.number().int().positive().optional().catch(undefined);

const FiltersSchema = z.object({
  q: optionalString,
  genre: optionalId,
  genreName: optionalString,
  lang: z.string().regex(/^[a-z]{2}$/).optional().catch(undefined),
  sort: z.enum(SORT_VALUES).catch(DEFAULT_SORT),
  release: z.enum(RELEASE_OPTIONS.map((o) => o.value) as [string, ...string[]]).catch(""),
  rating: z.enum(["", "6", "7", "8"]).catch(""),
  keyword: optionalId,
  keywordName: optionalString,
});
export type Filters = z.infer<typeof FiltersSchema>;

/** URL parameter names (genre_id/genre_name/with_keywords/keyword_name are kept for old links). */
const PARAM: Record<keyof Filters, string> = {
  q: "q",
  genre: "genre_id",
  genreName: "genre_name",
  lang: "lang",
  sort: "sort",
  release: "release",
  rating: "rating",
  keyword: "with_keywords",
  keywordName: "keyword_name",
};

export function parseFilters(params: URLSearchParams): Filters {
  const raw: Record<string, string | undefined> = {};
  for (const [key, name] of Object.entries(PARAM)) raw[key] = params.get(name) ?? undefined;
  return FiltersSchema.parse(raw);
}

/** Apply a change to the URL params, dropping empty and default values. */
export function withFilters(params: URLSearchParams, patch: Partial<Filters>): URLSearchParams {
  const next = new URLSearchParams(params);
  for (const [key, value] of Object.entries(patch) as [keyof Filters, Filters[keyof Filters]][]) {
    const name = PARAM[key];
    if (value === undefined || value === "" || (key === "sort" && value === DEFAULT_SORT)) next.delete(name);
    else next.set(name, String(value));
  }
  return next;
}

export function hasActiveFilters(f: Filters): boolean {
  return Boolean(f.q || f.genre || f.lang || f.release || f.rating || f.keyword || f.sort !== DEFAULT_SORT);
}

/** Year range for a release option. */
export function releaseRange(release: string): { from?: string; to?: string } {
  if (/^\d{4}$/.test(release)) return { from: `${release}-01-01`, to: `${release}-12-31` };
  const decade = /^(\d{3})0s$/.exec(release);
  if (decade) return { from: `${decade[1]}0-01-01`, to: `${decade[1]}9-12-31` };
  if (release === "older") return { to: "1989-12-31" };
  return {};
}

export type Category = "trending-lately" | "top-rated" | undefined;

/** The TMDb request for one page of results. Search ignores the other filters (TMDb doesn't support them). */
export function buildTmdbUrl(
  base: string,
  apiKey: string,
  type: "movie" | "tv",
  f: Filters,
  page: number,
  category: Category,
): string {
  const url = new URL(base);
  if (f.q) {
    url.pathname += `/search/${type}`;
    url.searchParams.set("query", f.q);
  } else if (category === "trending-lately") {
    url.pathname += `/trending/${type}/day`;
  } else if (category === "top-rated") {
    url.pathname += `/${type}/top_rated`;
  } else {
    url.pathname += `/discover/${type}`;
    const sort = type === "tv" ? f.sort.replace("primary_release_date", "first_air_date") : f.sort;
    url.searchParams.set("sort_by", sort);
    if (f.genre) url.searchParams.set("with_genres", String(f.genre));
    if (f.lang) url.searchParams.set("with_original_language", f.lang);
    if (f.keyword) url.searchParams.set("with_keywords", String(f.keyword));
    if (f.rating) {
      url.searchParams.set("vote_average.gte", f.rating);
      url.searchParams.set("vote_count.gte", "200"); // keep "8+" from being filled by titles with 3 votes
    } else if (f.sort === "vote_average.desc") {
      url.searchParams.set("vote_count.gte", "200");
    }
    const { from, to } = releaseRange(f.release);
    const dateKey = type === "movie" ? "primary_release_date" : "first_air_date";
    if (from) url.searchParams.set(`${dateKey}.gte`, from);
    if (to) url.searchParams.set(`${dateKey}.lte`, to);
  }
  url.searchParams.set("api_key", apiKey);
  url.searchParams.set("page", String(page));
  return url.toString();
}
