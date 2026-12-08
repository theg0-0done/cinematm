import { FaPlay, FaStar, FaPlus, FaCheck } from "react-icons/fa";
import { useContext } from "react";
import { CinemaContext } from "../context/CinemaContext";
import { Link } from "react-router-dom";
import { resumeLabel } from "../lib/watchHistory";

/** One hero slide. Only the active slide shows its text, so two titles never overlap during the cross-fade. */
function MovieReview({ movie, isActive = true, onPrev, onNext }) {
  const { setWatchlist, watchlist, tvGenres, mvGenres, recentlyWatched } = useContext(CinemaContext);

  if (!movie.v_backdrop) return null;

  const mediaType = movie.media_type || "movie";
  const title = movie.title || movie.name || "";
  const inWatchlist = watchlist.some((m) => m.id === movie.id);
  const rating = movie.vote_average ? movie.vote_average.toFixed(1) : "";
  const year = movie.first_air_date?.split("-")[0] || movie.release_date?.split("-")[0];
  const saved = recentlyWatched.find((e) => e.id === movie.id && e.media_type === mediaType);
  const resume = resumeLabel(saved);

  const toggleWatchlist = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setWatchlist((prev) =>
      inWatchlist
        ? prev.filter((item) => item.id !== movie.id)
        : [...prev, { id: movie.id, media_type: mediaType }]
    );
  };

  const allGenres = [...(mvGenres || []), ...(tvGenres || [])];
  const genreNames = (movie.genre_ids || [])
    .map((id) => allGenres.find((g) => g.id === id)?.name)
    .filter(Boolean)
    .slice(0, 1); // first genre only

  const meta = [
    rating && (
      <span key="rating" className="flex items-center gap-1 font-semibold text-white">
        <FaStar className="text-[#ffd700]" size={13} aria-hidden="true" />
        {rating}
      </span>
    ),
    year && <span key="year">{year}</span>,
    <span key="type">{mediaType === "tv" ? "TV Series" : "Movie"}</span>,
    ...genreNames.map((g) => <span key={g}>{g}</span>),
  ].filter(Boolean);

  return (
    <div className="relative w-full h-full flex flex-col justify-end pb-12 lg:pb-14 isolate">
      {/* Background + scrims, faded out at the bottom so the hero melts into the page (no hard edge) */}
      <div
        className="absolute inset-0 -z-[1] pointer-events-none"
        style={{
          maskImage: "linear-gradient(to bottom, black 0%, black 62%, transparent 100%)",
          WebkitMaskImage: "linear-gradient(to bottom, black 0%, black 62%, transparent 100%)",
        }}
      >
        {/* Background: backdrop on desktop, poster on phones */}
        <div
          className="absolute inset-0 bg-cover bg-[center_20%] bg-no-repeat hidden md:block"
          style={{
            backgroundImage: `url(https://image.tmdb.org/t/p/w1280${movie.v_backdrop})`,
            // image starts right at the top (under the navbar's dark fade) and fades out at the bottom
            maskImage: "linear-gradient(to bottom, black 0%, black 85%, transparent)",
            WebkitMaskImage: "linear-gradient(to bottom, black 0%, black 85%, transparent)"
          }}
        />
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat md:hidden"
          style={{ backgroundImage: `url(https://image.tmdb.org/t/p/w780${movie.poster_path})` }}
        />
        {/* Scrims: strong at the bottom so the text stays readable over busy posters */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#080810] via-[#080810]/60 to-transparent pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-[60%] bg-gradient-to-t from-[#080810] via-[#080810]/85 to-transparent pointer-events-none md:hidden" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#080810]/90 via-[#080810]/30 to-transparent pointer-events-none hidden md:block" />
      </div>

      {/* Previous / next */}
      {onPrev && (
        <button
          onClick={onPrev}
          tabIndex={isActive ? 0 : -1}
          className="absolute left-1 md:left-4 top-1/2 -translate-y-1/2 z-20 w-11 h-11 flex items-center justify-center text-white/70 hover:text-white transition-colors"
          aria-label="Previous title"
        >
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
      )}
      {onNext && (
        <button
          onClick={onNext}
          tabIndex={isActive ? 0 : -1}
          className="absolute right-1 md:right-4 top-1/2 -translate-y-1/2 z-20 w-11 h-11 flex items-center justify-center text-white/70 hover:text-white transition-colors"
          aria-label="Next title"
        >
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
      )}

      {/* Text: only the active slide's is visible and focusable */}
      <div
        aria-hidden={!isActive}
        className={`relative z-10 px-4 md:px-8 max-w-[820px] transition-[opacity,transform] duration-500 ${
          isActive ? "opacity-100 translate-y-0 delay-150" : "opacity-0 translate-y-2 invisible pointer-events-none"
        }`}
      >
        {/* Title as text: most backdrops already carry the logo, so logo art would repeat it */}
        <h1 className="mb-3 text-white text-[2rem] md:text-[3.2rem] font-extrabold leading-[1.05] line-clamp-2 drop-shadow-[0_4px_24px_rgba(0,0,0,0.6)]">
          {title}
        </h1>

        <div className="flex flex-wrap items-center gap-2 mb-3 text-sm text-white/85">
          {meta.reduce((prev, curr, i) => (i === 0 ? [curr] : [...prev, <span key={`sep-${i}`} className="opacity-40" aria-hidden="true">•</span>, curr]), [])}
        </div>

        {movie.overview && (
          <p className="hidden lg:block text-white/90 text-sm mb-4 max-w-2xl line-clamp-3 leading-relaxed">{movie.overview}</p>
        )}

        <div className="flex items-center gap-3">
          <Link
            to={`/${mediaType}/${movie.id}#watch`}
            tabIndex={isActive ? 0 : -1}
            className="press flex items-center gap-2 bg-white text-[#080810] pl-5 pr-6 h-12 rounded-full font-bold text-[0.95rem] no-underline hover:bg-white/90"
          >
            <FaPlay size={13} aria-hidden="true" />
            {resume ? (
              <span className="flex flex-col leading-tight">
                <span>Resume</span>
                <span className="text-[0.75rem] font-semibold text-black/60">{resume}</span>
              </span>
            ) : (
              "Play"
            )}
          </Link>
          <button
            onClick={toggleWatchlist}
            tabIndex={isActive ? 0 : -1}
            aria-pressed={inWatchlist}
            aria-label={inWatchlist ? `Remove ${title} from watchlist` : `Add ${title} to watchlist`}
            title={inWatchlist ? "In your watchlist" : "Add to watchlist"}
            className={`press w-12 h-12 rounded-full flex items-center justify-center border backdrop-blur-md transition-colors ${
              inWatchlist ? "bg-[#00c3ff] border-[#00c3ff] text-white" : "bg-white/10 border-white/25 text-white hover:bg-white/20"
            }`}
          >
            {inWatchlist ? <FaCheck size={15} aria-hidden="true" /> : <FaPlus size={15} aria-hidden="true" />}
          </button>
        </div>
      </div>
    </div>
  );
}

export default MovieReview;
