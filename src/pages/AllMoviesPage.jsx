import { useContext, useEffect, useState, useCallback, useRef } from "react";
import { IoSearchOutline } from "react-icons/io5";
import { FaTimes } from "react-icons/fa";
import { FiAlertCircle } from "react-icons/fi";
import { useParams, Link, useSearchParams } from "react-router-dom";
import MovieCard from "../components/MovieCard";
import Dropdown from "../components/Dropdown";
import { CinemaContext } from "../context/CinemaContext";
import {
  RATING_OPTIONS,
  RELEASE_OPTIONS,
  SORT_OPTIONS,
  buildTmdbUrl,
  hasActiveFilters,
  parseFilters,
  withFilters,
} from "../lib/discoverFilters";

const supportedCategories = ["trending-lately", "top-rated"];

const API_KEY = import.meta.env.VITE_TMDB_API_KEY;
const BASE_URL = "https://api.themoviedb.org/3";

/** Placeholder cards shown while a page of results loads (same size as real cards, so nothing jumps). */
const SkeletonGrid = ({ count = 18 }) =>
  Array.from({ length: count }, (_, i) => (
    <div key={i} className="flex flex-col gap-2" aria-hidden="true">
      <div className="aspect-[2/3] rounded-[10px] skeleton" />
      <div className="h-3 w-3/4 rounded skeleton" />
      <div className="h-3 w-1/3 rounded skeleton" />
    </div>
  ));

/** Search field that writes to the URL (?q=) after a pause; Back/links update the field. */
function UrlSearchBox({ placeholder, className = "" }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = (searchParams.get("q") || "").trim();
  const [input, setInput] = useState(q);
  const [syncedQ, setSyncedQ] = useState(q);
  if (q !== syncedQ) {
    setSyncedQ(q);
    setInput(q);
  }
  useEffect(() => {
    const typed = input.trim();
    if (typed === q) return;
    const t = setTimeout(() => {
      setSyncedQ(typed);
      setSearchParams((prev) => withFilters(prev, { q: typed || undefined }), { replace: true });
    }, 400);
    return () => clearTimeout(t);
  }, [input, q, setSearchParams]);

  return (
    <form
      role="search"
      onSubmit={(e) => e.preventDefault()}
      className={`flex items-center h-11 bg-white/[0.06] border border-white/10 rounded-full pl-4 pr-1 transition-colors focus-within:border-[#00c3ff] ${className}`}
    >
      <IoSearchOutline size={17} className="text-gray-400 shrink-0 mr-2" aria-hidden="true" />
      <input
        className="flex-1 min-w-0 bg-transparent border-none text-[16px] md:text-[0.9rem] text-white outline-none placeholder:text-gray-500"
        type="search"
        enterKeyHint="search"
        aria-label={placeholder}
        placeholder={placeholder}
        value={input}
        onChange={(e) => setInput(e.target.value)}
      />
      {input && (
        <button type="button" aria-label="Clear search" onClick={() => setInput("")} className="w-9 h-9 shrink-0 flex items-center justify-center text-gray-400 hover:text-[#00c3ff]">
          <FaTimes size={12} aria-hidden="true" />
        </button>
      )}
    </form>
  );
}

function Movies() {
  const { watchlist, languages, mvGenres, tvGenres } = useContext(CinemaContext);
  const { mediaType, category } = useParams();
  const genres   = mediaType === "movies" ? mvGenres : tvGenres;
  const tmdbType = mediaType === "movies" ? "movie" : "tv";
  const isWatchlist = mediaType === "watchlist";
  const isBrowse = !isWatchlist && (!category || supportedCategories.includes(category));

  // Every filter (and the search) lives in the URL: reload, links and Back all keep them.
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = parseFilters(searchParams);
  const setFilter = (patch) => setSearchParams(withFilters(searchParams, patch));

  const [results, setResults]             = useState([]);
  const [page, setPage]                   = useState(1);
  const [totalPages, setTotalPages]       = useState(1);
  const [isLoading, setIsLoading]         = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [watchlistItems, setWatchlistItems] = useState([]);

  const buildUrl = useCallback(
    (pageNum) => buildTmdbUrl(BASE_URL, API_KEY, tmdbType, filters, pageNum, isBrowse ? category : undefined),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tmdbType, searchParams.toString(), category, isBrowse]
  );
  const firstPageUrl = isBrowse ? buildUrl(1) : null;

  // First page whenever the filters change
  useEffect(() => {
    if (!firstPageUrl) return;
    let cancelled = false;
    const fetchFirstPage = async () => {
      setIsLoading(true);
      setResults([]);
      setPage(1);
      try {
        const res  = await fetch(firstPageUrl);
        const data = await res.json();
        if (cancelled) return;
        setResults((data.results || []).map((m) => ({ ...m, media_type: tmdbType })));
        setTotalPages(data.total_pages || 1);
      } catch (err) {
        console.error("TMDB fetch error:", err);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    fetchFirstPage();
    return () => { cancelled = true; };
  }, [firstPageUrl, tmdbType]);

  // Next page, appended (lazy loading as the viewer scrolls)
  const loadMore = useCallback(async () => {
    if (!isBrowse || isLoadingMore || isLoading || page >= totalPages) return;
    setIsLoadingMore(true);
    const nextPage = page + 1;
    try {
      const res  = await fetch(buildUrl(nextPage));
      const data = await res.json();
      const mapped = (data.results || []).map((m) => ({ ...m, media_type: tmdbType }));
      setResults((prev) => {
        const ids = new Set(prev.map((m) => m.id));
        return [...prev, ...mapped.filter((m) => !ids.has(m.id))];
      });
      setPage(nextPage);
    } catch (err) {
      console.error("TMDB load more error:", err);
    } finally {
      setIsLoadingMore(false);
    }
  }, [isBrowse, isLoadingMore, isLoading, page, totalPages, buildUrl, tmdbType]);

  // A sentinel under the grid loads the next page before the viewer reaches the end
  const sentinelRef = useRef(null);
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) loadMore(); }, { rootMargin: "800px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [loadMore]);

  // Watchlist fetching
  useEffect(() => {
    if (!isWatchlist) return;
    const fetchWatchlist = async () => {
      try {
        const valid = watchlist.filter((item) => item.media_type === "movie" || item.media_type === "tv");
        const data = await Promise.all(
          valid.map((item) => fetch(`${BASE_URL}/${item.media_type}/${item.id}?api_key=${API_KEY}`).then((r) => r.json()))
        );
        setWatchlistItems(data.map((item, i) => ({ ...item, media_type: valid[i].media_type })));
      } catch (error) {
        console.error(error);
      }
    };
    if (watchlist.length > 0) fetchWatchlist();
    else setWatchlistItems([]);
  }, [watchlist, isWatchlist]);

  const clearFilters = () => setSearchParams(new URLSearchParams());

  const typeLabel = mediaType === "movies" ? "movies" : "shows";
  const pageName = mediaType === "movies" ? "Movies" : "TV Shows";
  const categoryTitle =
    category === "trending-lately" ? `Trending ${pageName}` :
    category === "top-rated" ? `Top Rated ${pageName}` : null;

  const renderCard = (el, index) => <MovieCard key={`${el.media_type}-${el.id || index}`} movie={el} layout="grid" showRemove={isWatchlist} />;
  const searching = Boolean(filters.q);
  const showFilters = !isWatchlist && !category;

  // Watchlist search: filters the saved titles by name (kept in ?q= too)
  const watchQuery = (filters.q || "").toLowerCase();
  const shownWatchlist = watchQuery
    ? watchlistItems.filter((m) => (m.title || m.name || "").toLowerCase().includes(watchQuery))
    : watchlistItems;

  const genreOptions = [{ value: "", label: "All genres" }, ...(genres || []).map((g) => ({ value: String(g.id), label: g.name }))];
  const languageOptions = [
    { value: "", label: "Any language" },
    ...(languages || [])
      .slice()
      .sort((a, b) => a.english_name.localeCompare(b.english_name))
      .map((l) => ({ value: l.iso_639_1, label: l.english_name })),
  ];
  const sortOptions = SORT_OPTIONS.filter((o) => tmdbType === "movie" || o.value !== "revenue.desc");

  return (
    <section className="pt-[84px] md:pt-[96px] px-3 md:px-8 pb-[60px] md:pb-[40px] min-h-screen bg-transparent text-white">
      <div className="max-w-[1600px] mx-auto w-full">
        {isWatchlist ? (
          /* Watchlist: title with a search panel on the far right */
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <h1 className="text-[1.5rem] lg:text-[2rem] font-bold m-0 text-white">Your Watchlist</h1>
            <UrlSearchBox placeholder="Search your watchlist" className="w-full sm:w-[320px]" />
          </div>
        ) : (
          <div className="flex flex-col items-start gap-4 mb-6">
            {categoryTitle ? (
              <h1 className="text-[1.5rem] lg:text-[2rem] font-bold m-0 text-white">{categoryTitle}</h1>
            ) : (
              <h1 className="sr-only">{filters.genreName ? `${filters.genreName} ${pageName}` : pageName}</h1>
            )}

            {/* Keyword badge */}
            {filters.keywordName && (
              <div className="flex items-center gap-2 pl-4 pr-1 h-10 rounded-full bg-[#00c3ff]/10 border border-[#00c3ff]/30 text-[#00c3ff] text-[0.85rem] font-semibold">
                Keyword: <span className="font-bold">#{filters.keywordName}</span>
                <button
                  onClick={() => setFilter({ keyword: undefined, keywordName: undefined })}
                  aria-label="Remove keyword filter"
                  className="w-8 h-8 flex items-center justify-center rounded-full text-gray-400 hover:text-white"
                >
                  <FaTimes size={12} aria-hidden="true" />
                </button>
              </div>
            )}

            {showFilters && (
              /* Search + filters on one row (wraps on desktop, scrolls sideways on phones) */
              <div className="w-full flex flex-col md:flex-row md:flex-wrap md:items-center gap-2">
                <UrlSearchBox placeholder={`Search ${typeLabel}`} className="w-full md:w-auto md:flex-1 md:min-w-[240px]" />
                <div className="flex gap-2 overflow-x-auto -mx-3 px-3 pb-1 md:contents [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  <Dropdown
                    label="Genre"
                    disabled={searching}
                    active={Boolean(filters.genre)}
                    value={filters.genre ? String(filters.genre) : ""}
                    options={genreOptions}
                    onChange={(v) => {
                      const g = genres?.find((x) => String(x.id) === v);
                      setFilter({ genre: g?.id, genreName: g?.name });
                    }}
                  />
                  <Dropdown label="Release year" disabled={searching} active={Boolean(filters.release)} value={filters.release} options={RELEASE_OPTIONS} onChange={(v) => setFilter({ release: v })} />
                  <Dropdown label="Minimum rating" disabled={searching} active={Boolean(filters.rating)} value={filters.rating} options={RATING_OPTIONS} onChange={(v) => setFilter({ rating: v })} />
                  <Dropdown label="Original language" disabled={searching} active={Boolean(filters.lang)} value={filters.lang ?? ""} options={languageOptions} onChange={(v) => setFilter({ lang: v || undefined })} />
                  <Dropdown label="Sort by" disabled={searching} active={filters.sort !== "popularity.desc"} value={filters.sort} options={sortOptions} onChange={(v) => setFilter({ sort: v })} />
                  {hasActiveFilters(filters) && (
                    <button
                      onClick={clearFilters}
                      className="press shrink-0 flex items-center gap-2 h-11 px-4 rounded-full text-[0.9rem] font-semibold border border-[#00c3ff]/30 text-[#00c3ff] bg-[#00c3ff]/10 hover:bg-[#00c3ff]/20"
                    >
                      <FaTimes size={11} aria-hidden="true" /> Reset
                    </button>
                  )}
                </div>
                {searching && <p className="text-gray-500 text-[0.8rem] md:basis-full md:ml-1">Filters don't apply while searching.</p>}
              </div>
            )}
          </div>
        )}

        {/* Grid */}
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 gap-2 md:gap-5 w-full">
          {isWatchlist ? (
            watchlistItems.length === 0 ? (
              <div className="col-span-full flex flex-col items-center justify-center py-[100px] px-[20px] bg-white/[0.03] border border-white/[0.08] rounded-[24px] backdrop-blur-md">
                <div className="w-[80px] h-[80px] rounded-full bg-white/5 flex items-center justify-center mb-6 border border-white/10">
                  <FiAlertCircle size={40} className="text-gray-500" aria-hidden="true" />
                </div>
                <h2 className="text-white text-2xl font-bold mb-2">Your watchlist is empty</h2>
                <p className="text-gray-500 text-[1rem] max-w-[300px] text-center mb-8 leading-relaxed">
                  Tap the bookmark on any poster to save it here.
                </p>
                <Link
                  to="/"
                  className="press inline-flex items-center gap-3 px-8 py-4 rounded-full font-bold text-white no-underline transition-shadow duration-300 hover:shadow-[0_0_30px_rgba(0,195,255,0.3)]"
                  style={{ background: "linear-gradient(135deg, #00c3ff, #0088ff)" }}
                >
                  Browse recommendations
                </Link>
              </div>
            ) : shownWatchlist.length > 0 ? (
              shownWatchlist.map(renderCard)
            ) : (
              <p className="col-span-full text-gray-400 py-10 text-center">Nothing in your watchlist matches "{filters.q}".</p>
            )
          ) : isLoading ? (
            <SkeletonGrid />
          ) : results.length > 0 ? (
            results.map(renderCard)
          ) : (
            <div className="col-span-full flex flex-col items-center justify-center py-[80px] px-[20px] bg-white/[0.02] border border-white/[0.05] rounded-[24px]">
              <div className="w-[64px] h-[64px] rounded-full bg-white/5 flex items-center justify-center mb-5 border border-white/5">
                <IoSearchOutline size={30} className="text-gray-600" aria-hidden="true" />
              </div>
              <h2 className="text-white text-xl font-bold mb-2">No results found</h2>
              <p className="text-gray-500 text-[0.95rem] max-w-[320px] text-center leading-relaxed">
                We couldn't find any {typeLabel} matching {filters.q ? `"${filters.q}"` : "your filters"}.
              </p>
              {hasActiveFilters(filters) && (
                <button onClick={clearFilters} className="press mt-5 h-11 px-5 rounded-full border border-white/20 text-white font-semibold hover:bg-white/10">
                  Reset filters
                </button>
              )}
            </div>
          )}

          {isLoadingMore && <SkeletonGrid count={6} />}
        </div>

        {/* Lazy loading trigger */}
        {isBrowse && <div ref={sentinelRef} className="h-px" aria-hidden="true" />}
      </div>
    </section>
  );
}

export default Movies;
