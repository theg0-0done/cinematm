import { useEffect, useRef, useState, type ReactNode } from "react";
import { FaStepForward } from "react-icons/fa";
import {
  FEATURE_LABELS,
  availableProviders,
  buildEmbedUrl,
  loadPreferredProvider,
  savePreferredProvider,
  startIndex,
  type MediaRef,
} from "../lib/providers";
import { parsePlayerMessage, shouldSaveProgress } from "../lib/playerEvents";

export interface WatchProgress {
  currentTime: number;
  duration: number;
}

interface StreamPlayerProps {
  media: MediaRef;
  /** Accessible title for the iframe. */
  title: string;
  /** Shown above the player on the left (e.g. the episode title); the sources sit on the right. */
  heading?: ReactNode;
  /** Seconds to resume at; read once per title/episode so saving progress never reloads the player. */
  resumeAt?: number;
  /** Called (throttled) while a provider that reports progress is playing. */
  onProgress?: (progress: WatchProgress) => void;
  /** The next episode, if any: an "Up next" card appears when the episode ends. */
  next?: { label: string; onSelect: () => void };
}

/** How long a source may take before we offer the next one. */
const SLOW_AFTER_MS = 10_000;

const mediaKey = (m: MediaRef) => `${m.type}-${m.tmdbId}-${m.season ?? 0}-${m.episode ?? 0}`;

export default function StreamPlayer({ media, title, heading, resumeAt, onProgress, next: nextEpisode }: StreamPlayerProps) {
  const providers = availableProviders(media);
  const [index, setIndex] = useState(() => startIndex(providers, loadPreferredProvider()));
  const activeIndex = index < providers.length ? index : 0;
  const provider = providers[activeIndex];

  // Freeze the resume time per episode: later progress updates must not change the URL (that would reload the player).
  const key = mediaKey(media);
  const [resume, setResume] = useState({ key, startAt: resumeAt });
  if (resume.key !== key) setResume({ key, startAt: resumeAt });
  const startAt = resume.key === key ? resume.startAt : resumeAt;

  const url = buildEmbedUrl(providers, activeIndex, media, startAt);

  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const [slowUrl, setSlowUrl] = useState<string | null>(null);
  const [dismissedUrl, setDismissedUrl] = useState<string | null>(null);
  const isLoading = url !== null && loadedUrl !== url;
  const isSlow = isLoading && slowUrl === url && dismissedUrl !== url;

  useEffect(() => {
    if (!url) return;
    const t = window.setTimeout(() => setSlowUrl(url), SLOW_AFTER_MS);
    return () => window.clearTimeout(t);
  }, [url]);

  // Progress and "ended" from providers that post player events (origin and sender are checked).
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const lastSavedAt = useRef(0);
  const [endedKey, setEndedKey] = useState<string | null>(null);
  const showUpNext = Boolean(nextEpisode) && endedKey === key;
  const origins = provider?.eventOrigins;
  useEffect(() => {
    if (!origins || origins.length === 0) return;
    const onMessage = (e: MessageEvent) => {
      if (e.source !== iframeRef.current?.contentWindow) return;
      const ev = parsePlayerMessage(e.origin, e.data, origins);
      if (!ev) return;
      if (ev.event === "ended") setEndedKey(key);
      const now = Date.now();
      if (!onProgress || !shouldSaveProgress(ev, now, lastSavedAt.current)) return;
      lastSavedAt.current = now;
      onProgress({ currentTime: ev.currentTime, duration: ev.duration });
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [onProgress, origins, key]);

  const choose = (i: number) => {
    const p = providers[i];
    if (!p) return;
    setIndex(i);
    savePreferredProvider(p.id);
  };
  const nextSource = () => choose((activeIndex + 1) % providers.length);

  return (
    <div className="w-full flex flex-col gap-3">
      {/* Heading on the left, sources on the right */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 sm:gap-4">
        <div className="min-w-0">{heading}</div>
        {providers.length > 0 && (
          <div
            role="group"
            aria-label="Source"
            className="flex gap-1.5 overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0 sm:justify-end [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {providers.map((p, i) => {
              const active = i === activeIndex;
              const hint = p.features.map((f) => FEATURE_LABELS[f]).join(" · ");
              return (
                <button
                  key={p.id}
                  onClick={() => choose(i)}
                  aria-pressed={active}
                  title={hint || `Play from ${p.name}`}
                  className={`press shrink-0 h-9 px-3.5 rounded-full text-[0.8rem] font-semibold border transition-colors ${
                    active ? "bg-[#00c3ff] border-transparent text-white" : "bg-white/[0.06] border-white/10 text-gray-300 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {p.name}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-black/60 border border-white/[0.06] shadow-[0_10px_30px_rgba(0,0,0,0.4)]">
        {url ? (
          <iframe
            key={url}
            ref={iframeRef}
            src={url}
            title={title}
            onLoad={() => setLoadedUrl(url)}
            className="absolute inset-0 w-full h-full border-none"
            allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-white/50 text-sm">Stream unavailable</div>
        )}

        {isLoading && !isSlow && (
          <div className="pointer-events-none absolute inset-0 skeleton flex items-end p-4" aria-busy="true">
            <span className="text-[0.8rem] text-white/50">Loading {provider?.name}…</span>
          </div>
        )}

        {showUpNext && nextEpisode && (
          <div role="status" className="absolute right-3 bottom-3 max-w-[320px] rounded-xl bg-black/90 border border-white/15 p-4 shadow-[0_10px_40px_rgba(0,0,0,0.7)] animate-[overlayIn_200ms_ease-out]">
            <span className="block text-[0.75rem] uppercase tracking-widest text-gray-400 font-bold">Up next</span>
            <span className="block text-[0.95rem] text-white font-semibold mt-1 line-clamp-2">{nextEpisode.label}</span>
            <div className="flex gap-2 mt-3">
              <button onClick={nextEpisode.onSelect} className="press flex items-center gap-2 h-10 px-4 rounded-full bg-white text-black font-bold text-[0.85rem]">
                <FaStepForward size={11} aria-hidden="true" /> Play next
              </button>
              <button onClick={() => setEndedKey(null)} className="press h-10 px-4 rounded-full border border-white/20 text-white/85 text-[0.85rem]">
                Not now
              </button>
            </div>
          </div>
        )}

        {isSlow && (
          <div role="status" className="absolute inset-x-3 bottom-3 flex flex-wrap items-center gap-3 rounded-lg bg-black/85 border border-white/10 px-4 py-3 text-sm">
            <span className="text-white/80 flex-1 min-w-[12rem]">{provider?.name} is slow to load. Try another source?</span>
            {providers.length > 1 && (
              <button onClick={nextSource} className="press px-3 h-9 rounded-full bg-[#00c3ff] text-white font-semibold">
                Next source
              </button>
            )}
            <button onClick={() => setDismissedUrl(url)} className="press px-3 h-9 rounded-full border border-white/20 text-white/80">
              Keep waiting
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
