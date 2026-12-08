import { useState, useEffect, useRef, useContext } from "react";
import { useSearchParams } from "react-router-dom";
import { FaStar } from "react-icons/fa";
import { CinemaContext } from "../context/CinemaContext";
import { resumeAt } from "../lib/watchHistory";
import { nextEpisode } from "../lib/episodes";
import StreamPlayer from "./StreamPlayer";
import Dropdown from "./Dropdown";

const formatDate = (dateStr) => {
  if (!dateStr) return "";
  return new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
};

/** Positive whole number from a URL parameter, or null. */
const intParam = (v) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
};

/** One row of the episode list: still image, title, runtime underneath. */
function EpisodeRow({ ep, active, onSelect }) {
  return (
    <li>
      <button
        onClick={() => onSelect(ep.episode_number)}
        aria-current={active ? "true" : undefined}
        data-episode={ep.episode_number}
        className={`press w-full flex items-center gap-3 p-2 rounded-xl text-left transition-colors ${
          active ? "bg-[#00c3ff]/15 ring-1 ring-[#00c3ff]/60" : "hover:bg-white/[0.06]"
        }`}
      >
        <span className="relative shrink-0 w-[96px] aspect-video rounded-lg overflow-hidden bg-white/[0.06]">
          {ep.still_path && (
            <img src={`https://image.tmdb.org/t/p/w185${ep.still_path}`} alt="" loading="lazy" decoding="async" className="w-full h-full object-cover" />
          )}
        </span>
        <span className="flex-1 min-w-0">
          <span className={`text-[0.9rem] font-semibold line-clamp-2 leading-snug break-words ${active ? "text-[#00c3ff]" : "text-white"}`}>
            <span className="sr-only">Episode {ep.episode_number}: </span>
            {ep.name}
          </span>
          {ep.runtime ? <span className="block mt-1 text-[0.75rem] text-gray-400">{ep.runtime} min</span> : null}
        </span>
      </button>
    </li>
  );
}

/**
 * Series player: video on the left (episode title + sources above it), season switcher and
 * episode list on the right, the selected episode's details below. Season and episode live
 * in the URL (?s=2&e=5), so a reload or a shared link opens the same episode.
 */
export default function StreamEpisodesSection({ showId, showTitle, numberOfSeasons, imdbId }) {
  const { recentlyWatched, updateWatchProgress } = useContext(CinemaContext);
  const [searchParams, setSearchParams] = useSearchParams();
  const seasonsCount = numberOfSeasons || 1;
  const saved = recentlyWatched.find((e) => e.id === showId && e.media_type === "tv");

  // URL first, then where the viewer left off, then S1 E1
  const urlSeason = intParam(searchParams.get("s"));
  const urlEpisode = intParam(searchParams.get("e"));
  const fallbackSeason = saved?.season && saved.season <= seasonsCount ? saved.season : 1;
  const selectedSeason = Math.min(urlSeason ?? fallbackSeason, seasonsCount);
  const selectedEpisode = urlEpisode ?? (urlSeason ? 1 : selectedSeason === saved?.season ? saved?.episode ?? 1 : 1);

  const [season, setSeason] = useState({ number: null, data: null });
  const seasonData = season.number === selectedSeason ? season.data : null;
  const isLoadingSeason = season.number !== selectedSeason;
  const listRef = useRef(null);

  // Fetch the selected season's episodes
  useEffect(() => {
    let cancelled = false;
    const apiKey = import.meta.env.VITE_TMDB_API_KEY;
    fetch(`https://api.themoviedb.org/3/tv/${showId}/season/${selectedSeason}?api_key=${apiKey}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("fetch failed"))))
      .then((data) => !cancelled && setSeason({ number: selectedSeason, data }))
      .catch((e) => {
        console.error(e);
        if (!cancelled) setSeason({ number: selectedSeason, data: { episodes: [] } });
      });
    return () => { cancelled = true; };
  }, [showId, selectedSeason]);

  // Keep the selected episode visible inside the list (without scrolling the page)
  useEffect(() => {
    const list = listRef.current;
    const item = list?.querySelector(`[data-episode="${selectedEpisode}"]`);
    if (!list || !item) return;
    const top = item.offsetTop - list.offsetTop;
    if (top < list.scrollTop || top + item.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTo({ top: top - list.clientHeight / 2 + item.offsetHeight / 2, behavior: "smooth" });
    }
  }, [selectedEpisode, seasonData]);

  const goTo = (s, e) => {
    const next = new URLSearchParams(searchParams);
    next.set("s", String(s));
    next.set("e", String(e));
    setSearchParams(next, { replace: true });
    updateWatchProgress(showId, "tv", { season: s, episode: e });
  };
  const changeSeason = (s) => {
    if (s < 1 || s > seasonsCount || s === selectedSeason) return;
    goTo(s, 1);
  };
  const selectEpisode = (e) => {
    if (e !== selectedEpisode) goTo(selectedSeason, e);
  };

  const seasonOptions = Array.from({ length: seasonsCount }, (_, i) => ({ value: String(i + 1), label: `Season ${i + 1}` }));
  const episodes = seasonData?.episodes ?? [];
  const episodeData = episodes.find((ep) => ep.episode_number === selectedEpisode);

  // Next episode (rolls into the next season) for the "Up next" card
  const upNext = nextEpisode({ season: selectedSeason, episode: selectedEpisode }, seasonData?.episodes?.length, seasonsCount);
  const upNextName = upNext && upNext.season === selectedSeason ? episodes.find((ep) => ep.episode_number === upNext.episode)?.name : null;
  const next = upNext
    ? {
        label: `S${upNext.season} · E${upNext.episode}${upNextName ? ` · ${upNextName}` : ""}`,
        onSelect: () => goTo(upNext.season, upNext.episode),
      }
    : undefined;

  return (
    <section aria-label="Watch" className="w-full flex flex-col gap-6">
      <div className="flex flex-col lg:flex-row gap-5 lg:items-stretch">
        {/* Player with the episode title and sources above it */}
        <div className="flex-1 min-w-0">
          <StreamPlayer
            media={{ type: "tv", tmdbId: showId, imdbId: imdbId || null, season: selectedSeason, episode: selectedEpisode }}
            title={`${showTitle} S${selectedSeason}E${selectedEpisode}`}
            heading={
              <h2 className="text-[1.15rem] md:text-[1.35rem] font-bold text-white leading-tight whitespace-nowrap">
                S{selectedSeason} E{selectedEpisode}
              </h2>
            }
            resumeAt={resumeAt(saved, selectedSeason, selectedEpisode)}
            onProgress={(progress) => updateWatchProgress(showId, "tv", { season: selectedSeason, episode: selectedEpisode, progress })}
            next={next}
          />
        </div>

        {/* Seasons and episodes panel: as tall as the player column on desktop */}
        <aside aria-label="Episodes" className="w-full lg:w-[300px] xl:w-[320px] shrink-0 lg:relative">
          <div className="lg:absolute lg:inset-0 flex flex-col rounded-2xl bg-white/[0.035] border border-white/10 overflow-hidden">
            {/* Season picker: choose any season directly */}
            <div className="flex flex-col items-center p-2 border-b border-white/10">
              <Dropdown
                label="Season"
                variant="plain"
                value={String(selectedSeason)}
                options={seasonOptions}
                onChange={(v) => changeSeason(Number(v))}
              />
              <span className="block text-[0.75rem] text-gray-400 -mt-0.5" aria-live="polite">
                {isLoadingSeason ? "Loading…" : `${episodes.length} episodes`}
              </span>
            </div>

            {/* Episode list */}
            <ul ref={listRef} className="flex-1 min-h-0 max-h-[60vh] lg:max-h-none overflow-y-auto overscroll-contain p-2 flex flex-col gap-1 [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.2)_transparent]">
              {isLoadingSeason
                ? Array.from({ length: 6 }, (_, i) => (
                    <li key={i} className="flex items-center gap-3 p-2" aria-hidden="true">
                      <span className="w-[96px] aspect-video rounded-lg skeleton shrink-0" />
                      <span className="flex-1 flex flex-col gap-2">
                        <span className="h-3 w-3/4 rounded skeleton" />
                        <span className="h-3 w-1/4 rounded skeleton" />
                      </span>
                    </li>
                  ))
                : episodes.map((ep) => (
                    <EpisodeRow key={ep.id} ep={ep} active={ep.episode_number === selectedEpisode} onSelect={selectEpisode} />
                  ))}
            </ul>
          </div>
        </aside>
      </div>

      {/* Selected episode details */}
      <div className="flex flex-col gap-2 max-w-[900px]">
        <h3 className="text-[1.2rem] md:text-[1.5rem] font-bold text-white leading-tight">
          {episodeData?.name || `Episode ${selectedEpisode}`}
        </h3>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.9rem] text-gray-400">
          {episodeData?.vote_average > 0 && (
            <span className="flex items-center gap-1 text-white font-semibold">
              <FaStar className="text-[#ffd700]" size={13} aria-hidden="true" /> {episodeData.vote_average.toFixed(1)}
            </span>
          )}
          {episodeData?.runtime > 0 && <span>{episodeData.runtime} min</span>}
          {episodeData?.air_date && <span>{formatDate(episodeData.air_date)}</span>}
        </div>
        {episodeData?.overview && <p className="text-white/80 leading-relaxed text-[0.95rem]">{episodeData.overview}</p>}
      </div>
    </section>
  );
}
