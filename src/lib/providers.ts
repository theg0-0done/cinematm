import { z } from "zod";

export type MediaType = "movie" | "tv";

export interface MediaRef {
  type: MediaType;
  tmdbId: number;
  imdbId: string | null;
  season?: number;
  episode?: number;
}

export interface EmbedOptions {
  /** Seconds to start at. Only providers that support it use it. */
  startAt?: number;
  /** Where the provider should send the viewer if its own stream fails. */
  fallbackUrl?: string;
}

export const PROVIDER_IDS = ["vaplayer", "vidsrcto", "twoembed", "vidfast", "vidlink"] as const;
export type ProviderId = (typeof PROVIDER_IDS)[number];

export type ProviderFeature = "resume" | "auto-fallback";

export interface Provider {
  id: ProviderId;
  name: string;
  /** Which TMDb/IMDb IDs the provider accepts. */
  accepts: "imdb" | "tmdb" | "either";
  /** Origins allowed to send us player events (postMessage). */
  eventOrigins: readonly string[];
  features: readonly ProviderFeature[];
  build: (media: MediaRef, opts: EmbedOptions) => string;
}

const isTv = (m: MediaRef): m is MediaRef & { season: number; episode: number } =>
  m.type === "tv" && typeof m.season === "number" && typeof m.episode === "number";

/** Prefer the IMDb ID (more widely indexed), fall back to TMDb. */
const anyId = (m: MediaRef): string => m.imdbId ?? String(m.tmdbId);

/**
 * Provider chain, in the order the player tries them.
 * IMDb-first providers come first; TMDb-only ones guarantee a stream when TMDb has no IMDb ID.
 * Domains checked responding on 2026-11-27 (embed.su, autoembed.cc and videasy were down then).
 */
export const PROVIDERS: readonly Provider[] = [
  {
    id: "vaplayer",
    name: "VAPlayer",
    accepts: "imdb",
    eventOrigins: [],
    features: [],
    build: (m) =>
      isTv(m)
        ? `https://vaplayer.ru/embed/tv/${m.imdbId}/${m.season}/${m.episode}?autoplay=0`
        : `https://vaplayer.ru/embed/movie/${m.imdbId}?autoplay=0`,
  },
  {
    id: "vidsrcto",
    name: "VidSrc",
    accepts: "either",
    eventOrigins: [],
    features: [],
    build: (m) =>
      isTv(m)
        ? `https://vidsrc.to/embed/tv/${anyId(m)}/${m.season}/${m.episode}`
        : `https://vidsrc.to/embed/movie/${anyId(m)}`,
  },
  {
    id: "twoembed",
    name: "2Embed",
    accepts: "either",
    eventOrigins: [],
    features: [],
    build: (m) =>
      isTv(m)
        ? `https://www.2embed.cc/embedtv/${anyId(m)}&s=${m.season}&e=${m.episode}`
        : `https://www.2embed.cc/embed/${anyId(m)}`,
  },
  {
    id: "vidfast",
    name: "VidFast",
    accepts: "tmdb",
    eventOrigins: [],
    features: [],
    build: (m) =>
      isTv(m)
        ? `https://vidfast.vc/tv/${m.tmdbId}/${m.season}/${m.episode}`
        : `https://vidfast.vc/movie/${m.tmdbId}`,
  },
  {
    id: "vidlink",
    name: "VidLink",
    accepts: "tmdb",
    eventOrigins: ["https://vidlink.pro"],
    features: ["resume", "auto-fallback"],
    build: (m, opts) => {
      const params = new URLSearchParams({ primaryColor: "00c3ff", autoplay: "false", nextbutton: "false" });
      if (opts.startAt && opts.startAt > 0) params.set("startAt", String(Math.floor(opts.startAt)));
      if (opts.fallbackUrl) params.set("fallback_url", opts.fallbackUrl);
      const path = isTv(m) ? `tv/${m.tmdbId}/${m.season}/${m.episode}` : `movie/${m.tmdbId}`;
      return `https://vidlink.pro/${path}?${params}`;
    },
  },
];

export const FEATURE_LABELS: Record<ProviderFeature, string> = {
  resume: "Resumes where you left off",
  "auto-fallback": "Switches source by itself if the stream fails",
};

/** Providers that can play this title with the IDs we have. */
export function availableProviders(media: MediaRef): Provider[] {
  return PROVIDERS.filter((p) => {
    if (media.type === "tv" && !isTv(media)) return false;
    return p.accepts !== "imdb" || Boolean(media.imdbId);
  });
}

/** Build the URL for provider `index` of `list`, wiring its fallback to the next provider in the list. */
export function buildEmbedUrl(list: readonly Provider[], index: number, media: MediaRef, startAt?: number): string | null {
  const provider = list[index];
  if (!provider) return null;
  const next = list.length > 1 ? list[(index + 1) % list.length] : undefined;
  const fallbackUrl = provider.features.includes("auto-fallback") && next ? next.build(media, {}) : undefined;
  return provider.build(media, { startAt, fallbackUrl });
}

/** Index of the saved provider in `list`, or 0 when it isn't available for this title. */
export function startIndex(list: readonly Provider[], preferred: ProviderId | null): number {
  if (!preferred) return 0;
  const i = list.findIndex((p) => p.id === preferred);
  return i === -1 ? 0 : i;
}

const PREFERRED_KEY = "cinematm.preferredSource";
const ProviderIdSchema = z.enum(PROVIDER_IDS);

export function parsePreferredProvider(raw: string | null): ProviderId | null {
  const result = ProviderIdSchema.safeParse(raw);
  return result.success ? result.data : null;
}

export function loadPreferredProvider(): ProviderId | null {
  try {
    return parsePreferredProvider(localStorage.getItem(PREFERRED_KEY));
  } catch {
    return null;
  }
}

export function savePreferredProvider(id: ProviderId): void {
  try {
    localStorage.setItem(PREFERRED_KEY, id);
  } catch {
    /* storage full or blocked: the choice just isn't remembered */
  }
}
