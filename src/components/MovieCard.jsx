import { useContext, useState } from "react";
import { Link } from "react-router-dom";
import { CinemaContext } from "../context/CinemaContext";
import { FaPlus, FaCheck, FaTimes, FaPlay, FaStar, FaBookmark, FaRegBookmark } from "react-icons/fa";
import { progressFraction, resumeLabel } from "../lib/watchHistory";

const IMG = "https://image.tmdb.org/t/p";

/** Poster/backdrop image with a shimmer until it has loaded. */
function CardImage({ src, srcSet, sizes, className = "" }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <>
      {!loaded && <div className="absolute inset-0 skeleton" aria-hidden="true" />}
      <img
        src={src}
        srcSet={srcSet}
        sizes={sizes}
        alt=""
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        className={`w-full h-full object-cover transition-[opacity,transform] duration-500 ${loaded ? "opacity-100" : "opacity-0"} ${className}`}
      />
    </>
  );
}

function MovieCard({ movie, layout = "vertical", showRemove = false }) {
  const { setWatchlist, watchlist, removeRecentlyWatched } = useContext(CinemaContext);

  if (!movie.poster_path) return null;

  const inWatchlist = watchlist.some((m) => m.id === movie.id);
  const mediaType = movie.media_type || "movie";
  const title = movie.title || movie.name || "";
  const year = (movie.release_date || movie.first_air_date || "").slice(0, 4);
  const href = `/${mediaType}/${movie.id}`;

  const toggleWatchlist = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setWatchlist((prev) =>
      inWatchlist ? prev.filter((m) => m.id !== movie.id) : [...prev, { ...movie, media_type: mediaType }]
    );
  };

  // Horizontal layout for Hero sections
  if (layout === "horizontal") {
    return (
      <div className="group/card relative w-full aspect-[21/9] md:aspect-[2.4/1] rounded-[15px] overflow-hidden bg-[#0b0c10] border border-white/5 transition-all duration-500 snap-center">
        <Link to={href} className="block w-full h-full relative" aria-label={title}>
          <CardImage
            src={`${IMG}/w1280${movie.v_backdrop || movie.backdrop_path || movie.poster_path}`}
            className="lg:group-hover/card:scale-[1.05]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-60" />
        </Link>
        <button
          onClick={toggleWatchlist}
          aria-pressed={inWatchlist}
          aria-label={inWatchlist ? `Remove ${title} from watchlist` : `Add ${title} to watchlist`}
          className={`press absolute top-6 right-6 w-11 h-11 md:w-12 md:h-12 rounded-full flex items-center justify-center border transition-colors duration-300 cursor-pointer backdrop-blur-md z-10
            ${inWatchlist ? "bg-[#00c3ff] border-[#00c3ff] text-white" : "bg-black/30 border-white/20 text-white hover:border-[#00c3ff]"}`}
        >
          {inWatchlist ? <FaCheck size={16} aria-hidden="true" /> : <FaPlus size={16} aria-hidden="true" />}
        </button>
      </div>
    );
  }

  // Continue Watching: backdrop, progress, episode, resume straight into the player, remove from row
  if (layout === "recently_watched") {
    const watched = progressFraction(movie);
    const label = resumeLabel(movie);
    const episodeLabel = mediaType === "tv" && movie.season && movie.episode ? `S${movie.season} · E${movie.episode}` : null;
    return (
      <div className="group/card relative flex flex-col gap-3 w-[240px] shrink-0 snap-center">
        <Link
          to={`${href}#watch`}
          aria-label={`Resume ${title}${label ? `, ${label}` : ""}`}
          className="press relative aspect-video rounded-[10px] overflow-hidden bg-[#1a1c23] border border-white/[0.05] shadow-lg transition-[border-color,box-shadow] duration-300 lg:group-hover/card:border-[#00c3ff]/30 lg:group-hover/card:shadow-[0_12px_24px_rgba(0,195,255,0.15)]"
        >
          <CardImage src={`${IMG}/w500${movie.backdrop_path || movie.poster_path}`} className="lg:group-hover/card:scale-[1.05]" />
          <div className="absolute inset-0 bg-black/30 lg:group-hover/card:bg-black/10 transition-colors duration-300" />

          {/* Progress bar (empty until a source reports how far in the viewer is) */}
          <div className="absolute inset-x-0 bottom-0 h-[4px] bg-white/25" role="progressbar" aria-label="Watched" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((watched ?? 0) * 100)}>
            <div className="h-full bg-[#00c3ff] rounded-r-full" style={{ width: `${(watched ?? 0) * 100}%` }} />
          </div>

          {/* Play: always shown on touch screens, on hover with a mouse */}
          <div className="absolute inset-0 flex items-center justify-center [@media(hover:hover)]:opacity-0 lg:group-hover/card:opacity-100 transition-opacity duration-300">
            <div className="w-12 h-12 rounded-full bg-black/40 backdrop-blur-sm border border-white/40 flex items-center justify-center text-white pl-1">
              <FaPlay size={16} aria-hidden="true" />
            </div>
          </div>
        </Link>

        <button
          onClick={() => removeRecentlyWatched(movie.id, mediaType)}
          aria-label={`Remove ${title} from Continue Watching`}
          title="Remove from Continue Watching"
          className="press absolute top-2 right-2 w-9 h-9 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-white flex items-center justify-center [@media(hover:hover)]:opacity-0 group-hover/card:opacity-100 focus-visible:opacity-100 transition-opacity hover:bg-red-600"
        >
          <FaTimes size={13} aria-hidden="true" />
        </button>

        <Link to={href} className="min-w-0 px-1 no-underline">
          <h3 className="m-0 text-[0.95rem] font-semibold text-white leading-tight truncate transition-colors lg:group-hover/card:text-[#00c3ff]">
            {title}
          </h3>
          {episodeLabel && <span className="block mt-1 text-[0.75rem] text-gray-400 truncate">{episodeLabel}</span>}
        </Link>
      </div>
    );
  }

  // Grid (browse pages) and vertical (rows) poster cards
  return (
    <div className={`group/card relative flex flex-col gap-2 ${layout === "grid" ? "w-full" : "w-[150px] min-w-[150px] md:w-[160px] md:min-w-[160px]"}`}>
      <Link
        to={href}
        aria-label={`${title}${year ? ` (${year})` : ""}`}
        className="press relative aspect-[2/3] rounded-[10px] overflow-hidden bg-[#1a1c23] border border-white/[0.05] shadow-lg transition-[border-color,box-shadow,transform] duration-300 lg:group-hover/card:-translate-y-1 lg:group-hover/card:border-[#00c3ff]/30 lg:group-hover/card:shadow-[0_12px_24px_rgba(0,195,255,0.15)]"
      >
        <CardImage
          src={`${IMG}/w342${movie.poster_path}`}
          srcSet={`${IMG}/w185${movie.poster_path} 185w, ${IMG}/w342${movie.poster_path} 342w, ${IMG}/w500${movie.poster_path} 500w`}
          sizes={layout === "grid" ? "(min-width: 1280px) 200px, (min-width: 768px) 22vw, 33vw" : "160px"}
          className="lg:group-hover/card:scale-[1.05]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 lg:group-hover/card:opacity-100 transition-opacity duration-300" />
      </Link>

      {/* Watchlist: one tap on the poster corner (JustWatch style); X on the watchlist page */}
      {showRemove ? (
        <button
          onClick={toggleWatchlist}
          aria-label={`Remove ${title} from watchlist`}
          title="Remove from watchlist"
          className="press absolute top-2 right-2 w-9 h-9 rounded-full bg-black/60 backdrop-blur-md border border-white/10 text-white flex items-center justify-center transition-colors hover:bg-red-600 hover:border-red-600 z-20 shadow-lg"
        >
          <FaTimes size={14} aria-hidden="true" />
        </button>
      ) : (
        <button
          onClick={toggleWatchlist}
          aria-pressed={inWatchlist}
          aria-label={inWatchlist ? `Remove ${title} from watchlist` : `Add ${title} to watchlist`}
          title={inWatchlist ? "In your watchlist" : "Add to watchlist"}
          className={`press absolute top-2 right-2 w-9 h-9 rounded-full flex items-center justify-center z-20 backdrop-blur-md border transition-[opacity,background-color] ${
            inWatchlist
              ? "bg-[#00c3ff] border-[#00c3ff] text-white"
              : "bg-black/55 border-white/15 text-white [@media(hover:hover)]:opacity-0 group-hover/card:opacity-100 focus-visible:opacity-100 hover:bg-black/75"
          }`}
        >
          {inWatchlist ? <FaBookmark size={14} aria-hidden="true" /> : <FaRegBookmark size={14} aria-hidden="true" />}
        </button>
      )}

      <div className="flex items-start justify-between gap-2 px-1">
        <Link to={href} className="flex-1 min-w-0 no-underline" tabIndex={-1}>
          <h3 className="m-0 text-[0.85rem] font-semibold text-white leading-tight truncate transition-colors lg:group-hover/card:text-[#00c3ff]">
            {title}
          </h3>
          <span className="block text-[0.75rem] text-gray-500 font-medium truncate">
            {year}
          </span>
        </Link>
        {movie.vote_average > 0 && (
          <div className="flex items-center gap-1 shrink-0 pt-[1px]">
            <FaStar size={10} className="text-[#ffd700]" aria-hidden="true" />
            <span className="text-[0.75rem] font-bold text-gray-300">
              <span className="sr-only">Rated </span>
              {movie.vote_average.toFixed(1)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export default MovieCard;
