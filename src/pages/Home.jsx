import { useContext, useState, useEffect, useRef } from "react";
import { CinemaContext } from "../context/CinemaContext";
import MovieCard from "../components/MovieCard";
import MovieReview from "../components/MovieReview";
import GenreShowcaseSection from "../components/GenreShowcaseSection";
import CinematicMarketingBanner from "../components/CinematicMarketingBanner";
import CommunityInviteBanner from "../components/CommunityInviteBanner";
import { Link } from "react-router-dom";
import { IoIosArrowForward, IoIosArrowBack } from "react-icons/io";
import { FaStar } from "react-icons/fa";
import { useMediaQuery } from "../hooks/useMediaQuery";
import LazySection from "../components/LazySection";

/* ─────────────────────────────────────────────
   ALL SUB-COMPONENTS DEFINED OUTSIDE Home()
   so React never sees them as "new" types
   on re-renders caused by activeIndex changes.
───────────────────────────────────────────── */

/** Row title. When the row has a full list, the title itself links there ("Title ›"). */
const SectionHeader = ({ title, linkTo }) => (
  <div className="flex justify-between items-center mb-[20px]">
    <h2 className="text-white text-[1.25rem] lg:text-[1.75rem] font-bold leading-tight">
      {linkTo ? (
        <Link
          onClick={() => window.scrollTo({ top: 0 })}
          to={linkTo}
          className="group/title inline-flex items-center gap-1 no-underline text-white hover:text-[#00c3ff] transition-colors"
        >
          {title}
          <IoIosArrowForward size={20} className="text-white/50 transition-transform group-hover/title:translate-x-0.5" aria-hidden="true" />
        </Link>
      ) : (
        title
      )}
    </h2>
  </div>
);

/** Arrow buttons for a horizontal row (mouse users; touch users swipe). */
const ScrollButtons = ({ label, onScrollLeft, onScrollRight }) => (
  <>
    <button
      aria-label={`Scroll ${label} left`}
      className="hidden md:flex absolute left-2 top-1/2 -translate-y-1/2 z-10 items-center justify-center w-11 h-11 rounded-full bg-black/60 border border-white/10 text-white opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-all hover:bg-[#00c3ff]"
      onClick={onScrollLeft}
    >
      <IoIosArrowBack size={20} aria-hidden="true" />
    </button>
    <button
      aria-label={`Scroll ${label} right`}
      className="hidden md:flex absolute right-2 top-1/2 -translate-y-1/2 z-10 items-center justify-center w-11 h-11 rounded-full bg-black/60 border border-white/10 text-white opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-all hover:bg-[#00c3ff]"
      onClick={onScrollRight}
    >
      <IoIosArrowForward size={20} aria-hidden="true" />
    </button>
  </>
);

/** Placeholder posters while a row's data loads, so the page doesn't jump when it arrives. */
const RowSkeleton = ({ wide = false, listItem = false }) => {
  const Tag = listItem ? "li" : "div";
  return Array.from({ length: 6 }, (_, i) => (
    <Tag
      key={i}
      aria-hidden="true"
      className={`shrink-0 rounded-[10px] skeleton ${wide ? "w-[calc(100vw-2.5rem)] md:w-[640px] aspect-[16/9]" : "w-[150px] md:w-[160px] aspect-[2/3]"}`}
    />
  ));
};

const rowClass = "flex gap-3 overflow-x-auto overflow-y-visible py-3 snap-x snap-mandatory scroll-px-4 md:scroll-px-8 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden";

const CarouselSection = ({ title, linkTo, items, refEl, layout = "vertical", onScrollLeft, onScrollRight }) => (
  <section aria-label={title} className="py-6 md:py-8 px-4 md:px-8 overflow-hidden">
    <SectionHeader title={title} linkTo={linkTo} />
    <div className="relative group">
      <ScrollButtons label={title} onScrollLeft={onScrollLeft} onScrollRight={onScrollRight} />
      <div className={rowClass} ref={refEl}>
        {items.length === 0 && <RowSkeleton />}
        {items
          // TMDb's pages can repeat a title: show each one once
          .filter((item, i, all) => (item.poster_path || item.backdrop_path) && all.findIndex((x) => x.id === item.id && x.media_type === item.media_type) === i)
          .map((item) => (
            <div key={`${item.media_type}-${item.id}`} className="snap-start shrink-0">
              <MovieCard movie={item} layout={layout} />
            </div>
          ))}
      </div>
    </div>
  </section>
);

/** Numbered "Top 10" row, Apple TV style: big rank number beside each poster. */
const Top10Section = ({ title, linkTo, items, refEl, onScrollLeft, onScrollRight }) => (
  <section aria-label={title} className="py-6 md:py-8 px-4 md:px-8 overflow-hidden">
    <SectionHeader title={title} linkTo={linkTo} />
    <div className="relative group">
      <ScrollButtons label={title} onScrollLeft={onScrollLeft} onScrollRight={onScrollRight} />
      <ol className={rowClass} ref={refEl}>
        {items.length === 0 && <RowSkeleton listItem />}
        {items
          .filter((m) => m.poster_path)
          .slice(0, 10)
          .map((m, i) => (
            <li key={m.id} className="snap-start shrink-0 flex items-end">
              <span
                aria-hidden="true"
                className="relative z-10 text-[5.5rem] md:text-[7.5rem] font-black leading-[0.8] text-[#080810] [-webkit-text-stroke:2px_rgba(255,255,255,0.7)] [paint-order:stroke_fill] -mr-4 md:-mr-5 select-none tracking-[-0.06em] drop-shadow-[0_4px_12px_rgba(0,0,0,0.6)]"
              >
                {i + 1}
              </span>
              <Link
                to={`/${m.media_type || "movie"}/${m.id}`}
                className="press relative block w-[120px] md:w-[150px] aspect-[2/3] rounded-[10px] overflow-hidden border border-white/[0.06] shadow-lg hover:border-[#00c3ff]/40"
              >
                <span className="sr-only">{`Number ${i + 1}: ${m.title || m.name}`}</span>
                <img
                  src={`https://image.tmdb.org/t/p/w342${m.poster_path}`}
                  alt=""
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </Link>
            </li>
          ))}
      </ol>
    </div>
  </section>
);

const BannerCard = ({ movie }) => {
  const mediaType = movie.media_type || "movie";
  const title     = movie.title || movie.name || "";
  const date      = movie.release_date || movie.first_air_date || "";
  const year      = date.slice(0, 4);
  const rating    = movie.vote_average ? movie.vote_average.toFixed(1) : null;
  const backdrop  = movie.v_backdrop || movie.backdrop_path;
  if (!backdrop) return null;
  return (
    <Link
      to={`/${mediaType}/${movie.id}`}
      className="press block relative w-[calc(100vw-2.5rem)] md:w-[640px] aspect-[16/9] rounded-[14px] overflow-hidden shrink-0 snap-center no-underline group/banner border border-white/[0.07]"
    >
      <img
        src={`https://image.tmdb.org/t/p/w780${backdrop}`}
        alt=""
        className="w-full h-full object-cover transition-transform duration-500 lg:group-hover/banner:scale-105"
        loading="lazy"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 p-4">
        <h3 className="text-white font-bold text-base leading-tight mb-1 line-clamp-1">{title}</h3>
        <div className="flex items-center gap-2 text-xs text-gray-300">
          {rating && (
            <span className="flex items-center gap-1 text-[#ffd700] font-semibold">
              <FaStar size={10} aria-hidden="true" /> {rating}
            </span>
          )}
          {year && <span>{year}</span>}
        </div>
      </div>
    </Link>
  );
};

const BannerCarouselSection = ({ title, items, refEl, onScrollLeft, onScrollRight }) => (
  <section aria-label={title} className="py-6 md:py-8 px-4 md:px-8 overflow-hidden">
    <SectionHeader title={title} />
    <div className="relative group">
      <ScrollButtons label={title} onScrollLeft={onScrollLeft} onScrollRight={onScrollRight} />
      <div className={rowClass} ref={refEl}>
        {items.length === 0 && <RowSkeleton wide />}
        {items
          .filter((m) => m.v_backdrop || m.backdrop_path)
          .map((movie) => (
            <BannerCard key={movie.id} movie={movie} />
          ))}
      </div>
    </div>
  </section>
);

const ActorsCarousel = ({ actors, refEl, onScrollLeft, onScrollRight }) => (
  <section aria-label="Trending Actors" className="py-6 md:py-8 px-4 md:px-8 overflow-hidden">
    <SectionHeader title="Trending Actors" />
    <div className="relative group">
      <ScrollButtons label="Trending Actors" onScrollLeft={onScrollLeft} onScrollRight={onScrollRight} />
      <div className={rowClass} ref={refEl}>
        {actors.length === 0 && <RowSkeleton />}
        {actors.map(
          (actor) =>
            actor.profile_path && (
              <Link
                to={`/actor/${actor.id}`}
                key={actor.id}
                className="press relative shrink-0 w-[130px] md:w-[160px] aspect-[2/3] rounded-[14px] overflow-hidden group/cast cursor-pointer border border-white/5 transition-all duration-300 lg:hover:border-[#00c3ff]/30 lg:hover:shadow-[0_12px_30px_rgba(0,0,0,0.6)] snap-start no-underline"
              >
                <img
                  src={`https://image.tmdb.org/t/p/w342${actor.profile_path}`}
                  alt=""
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-700 lg:group-hover/cast:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0b0c10] via-black/10 to-transparent flex flex-col justify-end p-3">
                  <div className="font-bold text-[0.85rem] text-white leading-tight">{actor.name}</div>
                  {(actor.known_for?.[0]?.title || actor.known_for?.[0]?.name) && (
                    <div className="text-gray-400 text-[0.75rem] font-medium mt-0.5 truncate">
                      {actor.known_for?.[0]?.title || actor.known_for?.[0]?.name}
                    </div>
                  )}
                </div>
              </Link>
            )
        )}
      </div>
    </div>
  </section>
);

/* ─────────────────────────────────────────────
   HOME PAGE
───────────────────────────────────────────── */

const HERO_INTERVAL_MS = 7000;

function Home() {
  const {
    trendMovies,
    trendShows,
    trendActors,
    inCinema,
    upComing,
    trendAll,
    topMovies,
    topTv,
    recentlyWatched,
  } = useContext(CinemaContext);

  const [activeIndex, setActiveIndex] = useState(0);
  // Auto-advance stops while the viewer hovers, touches or tabs into the hero, and for reduced motion.
  const [heroPaused, setHeroPaused] = useState(false);
  const reduceMotion = useMediaQuery("(prefers-reduced-motion: reduce)");

  const top10Ref           = useRef(null);
  const trendShowsRef      = useRef(null);
  const topMoviesRef       = useRef(null);
  const topTvRef           = useRef(null);
  const inCinemaRef        = useRef(null);
  const upComingRef        = useRef(null);
  const trendActorsRef     = useRef(null);
  const recentlyWatchedRef = useRef(null);

  const heroMovies = trendAll.filter((m) => m.media_type !== "person").slice(0, 10);
  const heroCount  = heroMovies.length;

  const goPrev = () => setActiveIndex((p) => (p - 1 + heroCount) % heroCount);
  const goNext = () => setActiveIndex((p) => (p + 1) % heroCount);

  /* auto-advance hero */
  useEffect(() => {
    if (heroCount === 0 || heroPaused || reduceMotion) return;
    const id = setInterval(() => setActiveIndex((p) => (p + 1) % heroCount), HERO_INTERVAL_MS);
    return () => clearInterval(id);
  }, [heroCount, heroPaused, reduceMotion]);

  /* scroll a carousel ref by one viewport-width */
  const makeScrollHandler = (ref, dir) => () => {
    if (!ref.current) return;
    const el = ref.current;
    el.scrollBy({ left: dir === "left" ? -el.clientWidth * 0.75 : el.clientWidth * 0.75, behavior: "smooth" });
  };

  // Only the active slide and its neighbours are mounted: 3 hero images load instead of 10.
  const isNear = (i) => {
    if (heroCount === 0) return false;
    const d = Math.abs(i - activeIndex);
    return Math.min(d, heroCount - d) <= 1;
  };

  return (
    <section className="relative">

      {/* ── 1. HERO SLIDER ── */}
      <div
        aria-roledescription="carousel"
        aria-label="Featured today"
        onPointerEnter={() => setHeroPaused(true)}
        onPointerLeave={() => setHeroPaused(false)}
        onFocus={() => setHeroPaused(true)}
        onBlur={() => setHeroPaused(false)}
        className="relative isolate w-full h-[760px] lg:h-[620px] overflow-hidden"
      >
        {heroMovies.map((m, i) =>
          isNear(i) ? (
            <div
              key={m.id || m.name}
              className={`absolute inset-0 transition-opacity duration-700 ${i === activeIndex ? "opacity-100 z-[1]" : "opacity-0 z-0"}`}
            >
              <MovieReview movie={m} isActive={i === activeIndex} onPrev={goPrev} onNext={goNext} />
            </div>
          ) : null
        )}

        {/* ── Dot indicators (all screen sizes) ── */}
        <div className="absolute bottom-3 lg:bottom-4 left-1/2 -translate-x-1/2 z-10 flex gap-0.5">
          {heroMovies.map((m, i) => (
            <button
              key={i}
              onClick={() => setActiveIndex(i)}
              className="h-6 px-[3px] flex items-center cursor-pointer"
              aria-label={`Show ${m.title || m.name}`}
              aria-current={i === activeIndex ? "true" : undefined}
            >
              <span className={`block h-1.5 rounded-full transition-all duration-300 ${i === activeIndex ? "w-6 bg-[#00c3ff]" : "w-1.5 bg-white/40"}`} />
            </button>
          ))}
        </div>
      </div>

      {/* ── 2. CONTINUE WATCHING ── */}
      {recentlyWatched && recentlyWatched.length > 0 && (
        <CarouselSection
          title="Continue Watching"
          items={recentlyWatched}
          refEl={recentlyWatchedRef}
          layout="recently_watched"
          onScrollLeft={makeScrollHandler(recentlyWatchedRef, "left")}
          onScrollRight={makeScrollHandler(recentlyWatchedRef, "right")}
        />
      )}

      {/* ── 3. TOP 10 MOVIES TODAY ── */}
      <Top10Section
        title="Top 10 Movies Today"
        linkTo="movies/trending-lately"
        items={trendMovies}
        refEl={top10Ref}
        onScrollLeft={makeScrollHandler(top10Ref, "left")}
        onScrollRight={makeScrollHandler(top10Ref, "right")}
      />

      {/* ── 5. TRENDING TV SHOWS ── */}
      <CarouselSection
        title="Trending TV Shows"
        linkTo="tv-shows/trending-lately"
        items={trendShows}
        refEl={trendShowsRef}
        onScrollLeft={makeScrollHandler(trendShowsRef, "left")}
        onScrollRight={makeScrollHandler(trendShowsRef, "right")}
      />

      {/* ── 6. COMMUNITY BANNER ── */}
      <LazySection>
        <CommunityInviteBanner />
      </LazySection>

      {/* ── 7. GENRES ── */}
      <LazySection>
        <GenreShowcaseSection />
      </LazySection>

      {/* ── 8. TOP-RATED MOVIES ── */}
      <LazySection>
        <CarouselSection
          title="Top-Rated Movies"
          linkTo="movies/top-rated"
          items={topMovies}
          refEl={topMoviesRef}
          onScrollLeft={makeScrollHandler(topMoviesRef, "left")}
          onScrollRight={makeScrollHandler(topMoviesRef, "right")}
        />
      </LazySection>

      {/* ── 9. TOP-RATED TV SHOWS ── */}
      <LazySection>
        <CarouselSection
          title="Top-Rated TV Shows"
          linkTo="tv-shows/top-rated"
          items={topTv}
          refEl={topTvRef}
          onScrollLeft={makeScrollHandler(topTvRef, "left")}
          onScrollRight={makeScrollHandler(topTvRef, "right")}
        />
      </LazySection>

      {/* ── 10. CINEMATIC MARKETING BANNER ── */}
      <LazySection>
        <CinematicMarketingBanner />
      </LazySection>

      {/* ── 11. IN CINEMAS ── */}
      <LazySection>
        <BannerCarouselSection
          title="In Cinemas"
          items={inCinema}
          refEl={inCinemaRef}
          onScrollLeft={makeScrollHandler(inCinemaRef, "left")}
          onScrollRight={makeScrollHandler(inCinemaRef, "right")}
        />
      </LazySection>

      {/* ── 12. TRENDING ACTORS ── */}
      <LazySection>
        <ActorsCarousel
          actors={trendActors}
          refEl={trendActorsRef}
          onScrollLeft={makeScrollHandler(trendActorsRef, "left")}
          onScrollRight={makeScrollHandler(trendActorsRef, "right")}
        />
      </LazySection>

      {/* ── 13. COMING SOON ── */}
      <LazySection>
        <BannerCarouselSection
          title="Coming Soon"
          items={upComing}
          refEl={upComingRef}
          onScrollLeft={makeScrollHandler(upComingRef, "left")}
          onScrollRight={makeScrollHandler(upComingRef, "right")}
        />
      </LazySection>

    </section>
  );
}

export default Home;
