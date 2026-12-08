import { useContext, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { IoSearchOutline } from "react-icons/io5";
import { FaTimes } from "react-icons/fa";
import MovieCard from "../components/MovieCard";
import { CinemaContext } from "../context/CinemaContext";

const API_KEY = import.meta.env.VITE_TMDB_API_KEY;
const BASE_URL = "https://api.themoviedb.org/3";

const SkeletonGrid = () =>
  Array.from({ length: 12 }, (_, i) => (
    <div key={i} className="flex flex-col gap-2" aria-hidden="true">
      <div className="aspect-[2/3] rounded-[10px] skeleton" />
      <div className="h-3 w-3/4 rounded skeleton" />
    </div>
  ));

/** Full search page (the Search tab on phones, "See all results" on desktop). The query lives in ?q=. */
function SearchPage() {
  const { trendAll } = useContext(CinemaContext);
  const [searchParams, setSearchParams] = useSearchParams();
  const q = (searchParams.get("q") || "").trim();

  const [input, setInput] = useState(q);
  const [syncedQ, setSyncedQ] = useState(q);
  if (q !== syncedQ) {
    // Back/forward or a link changed the query: show it in the box
    setSyncedQ(q);
    setInput(q);
  }

  // Results remember which query they belong to; "loading" is simply "no results for this query yet".
  const [results, setResults] = useState({ q: "", titles: [], people: [] });
  const loading = Boolean(q) && results.q !== q;
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Typed text goes to the URL after a short pause (replace, so Back isn't full of half-typed words)
  useEffect(() => {
    const typed = input.trim();
    if (typed === q) return;
    const t = setTimeout(() => {
      setSyncedQ(typed);
      setSearchParams(typed ? { q: typed } : {}, { replace: true });
    }, 350);
    return () => clearTimeout(t);
  }, [input, q, setSearchParams]);

  useEffect(() => {
    if (!q) return;
    let cancelled = false;
    fetch(`${BASE_URL}/search/multi?api_key=${API_KEY}&query=${encodeURIComponent(q)}&page=1&include_adult=false`)
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return;
        const all = d.results || [];
        setResults({
          q,
          titles: all.filter((r) => (r.media_type === "movie" || r.media_type === "tv") && r.poster_path),
          people: all.filter((r) => r.media_type === "person" && r.profile_path),
        });
      })
      .catch(() => !cancelled && setResults({ q, titles: [], people: [] }));
    return () => { cancelled = true; };
  }, [q]);

  const popular = trendAll.filter((m) => m.media_type !== "person" && m.poster_path).slice(0, 12);
  const nothingFound = q && !loading && results.titles.length === 0 && results.people.length === 0;

  return (
    <section className="pt-[90px] px-[10px] md:px-[20px] pb-[60px] min-h-screen text-white">
      <div className="max-w-[1400px] mx-auto w-full flex flex-col gap-6">
        <h1 className="sr-only">Search</h1>
        <form
          role="search"
          onSubmit={(e) => { e.preventDefault(); inputRef.current?.blur(); }}
          className="flex items-center bg-white/[0.06] w-full max-w-[720px] border border-white/15 rounded-full px-4 h-14 focus-within:border-[#00c3ff] focus-within:shadow-[0_0_12px_rgba(0,195,255,0.25)]"
        >
          <IoSearchOutline size={20} className="text-gray-400 shrink-0 mr-3" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            enterKeyHint="search"
            aria-label="Search movies, shows and people"
            placeholder="Movies, shows, people…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="flex-1 min-w-0 bg-transparent border-none outline-none text-[17px] text-white placeholder:text-gray-500"
          />
          {input && (
            <button type="button" aria-label="Clear search" onClick={() => { setInput(""); inputRef.current?.focus(); }} className="w-10 h-10 flex items-center justify-center text-gray-400 hover:text-white">
              <FaTimes size={14} aria-hidden="true" />
            </button>
          )}
        </form>

        <p className="text-gray-400 text-[0.9rem] -mt-2" role="status" aria-live="polite">
          {!q ? "" : loading ? "Searching…" : nothingFound ? `No results for "${q}"` : `${results.titles.length + results.people.length} results for "${q}"`}
        </p>

        {!q && popular.length > 0 && (
          <div className="flex flex-col gap-4">
            <h2 className="text-[1.2rem] lg:text-[1.5rem] font-bold">Popular right now</h2>
            <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2 md:gap-5">
              {popular.map((m) => <MovieCard key={`${m.media_type}-${m.id}`} movie={m} layout="grid" />)}
            </div>
          </div>
        )}

        {q && results.people.length > 0 && !loading && (
          <div className="flex flex-col gap-3">
            <h2 className="text-[1.2rem] font-bold">People</h2>
            <div className="flex gap-4 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {results.people.map((p) => (
                <Link key={p.id} to={`/actor/${p.id}`} className="press shrink-0 w-[88px] flex flex-col items-center gap-2 no-underline">
                  <img src={`https://image.tmdb.org/t/p/w185${p.profile_path}`} alt="" loading="lazy" className="w-[80px] h-[80px] rounded-full object-cover border border-white/10" />
                  <span className="text-[0.8rem] text-white text-center leading-tight line-clamp-2">{p.name}</span>
                </Link>
              ))}
            </div>
          </div>
        )}

        {q && (loading || results.titles.length > 0) && (
          <div className="flex flex-col gap-3">
            <h2 className="text-[1.2rem] font-bold">Movies & shows</h2>
            <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2 md:gap-5">
              {loading ? <SkeletonGrid /> : results.titles.map((m) => <MovieCard key={`${m.media_type}-${m.id}`} movie={m} layout="grid" />)}
            </div>
          </div>
        )}

        {nothingFound && (
          <p className="text-gray-500 max-w-[420px]">Check the spelling, or try the original title. You can also browse <Link to="/movies" className="text-[#00c3ff]">Movies</Link> or <Link to="/tv-shows" className="text-[#00c3ff]">TV Shows</Link> by genre.</p>
        )}
      </div>
    </section>
  );
}

export default SearchPage;
