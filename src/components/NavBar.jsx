import { useState, useRef, useEffect } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { IoSearchOutline, IoClose, IoMenu, IoLogInOutline, IoPersonAddOutline } from "react-icons/io5";
import { FaFilm, FaTv, FaUser } from "react-icons/fa";

const API_KEY = import.meta.env.VITE_TMDB_API_KEY;
const BASE_URL = "https://api.themoviedb.org/3";

const TYPE_META = {
  movie:  { label: "Movie",  Icon: FaFilm, route: (id) => `/movie/${id}` },
  tv:     { label: "Show",   Icon: FaTv,   route: (id) => `/tv/${id}`    },
  person: { label: "Person", Icon: FaUser, route: (id) => `/actor/${id}` },
};

const LINKS = [
  { label: "Home", to: "/", end: true },
  { label: "Movies", to: "/movies" },
  { label: "TV Shows", to: "/tv-shows" },
  { label: "Watchlist", to: "/watchlist" },
];

function NavBar() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isHome = pathname === "/";

  const [searchOpen, setSearchOpen]       = useState(false);
  const [query, setQuery]                 = useState("");
  const [debouncedQuery, setDebouncedQ]   = useState("");
  const [searchResults, setSearchResults] = useState({ q: "", groups: null });
  const [scrolled, setScrolled]           = useState(false);

  const inputRef    = useRef(null);
  const searchRef   = useRef(null);
  const menuRef     = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);

  // Close the menu on outside press, Escape, or when the page changes
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e) => { if (e.key === "Escape") setMenuOpen(false); };
    const onDown = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [menuOpen]);
  const [menuPath, setMenuPath] = useState(pathname);
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setMenuOpen(false);
  }

  const handleScroll = () => window.scrollTo({ top: 0, behavior: "smooth" });

  // Debounce typing
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  // Live results
  useEffect(() => {
    if (!debouncedQuery) return;
    let cancelled = false;
    fetch(`${BASE_URL}/search/multi?api_key=${API_KEY}&query=${encodeURIComponent(debouncedQuery)}&page=1`)
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return;
        const groups = { movie: [], tv: [], person: [] };
        (d.results || []).slice(0, 15).forEach((item) => {
          if (groups[item.media_type]) groups[item.media_type].push(item);
        });
        setSearchResults({ q: debouncedQuery, groups });
      })
      .catch(() => !cancelled && setSearchResults({ q: debouncedQuery, groups: null }));
    return () => { cancelled = true; };
  }, [debouncedQuery]);

  const closeSearch = () => {
    setSearchOpen(false);
    setQuery("");
  };

  // Close on Escape / outside click
  useEffect(() => {
    if (!searchOpen) return;
    const handleKey = (e) => { if (e.key === "Escape") closeSearch(); };
    const handleClick = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) closeSearch();
    };
    document.addEventListener("keydown", handleKey);
    document.addEventListener("pointerdown", handleClick);
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.removeEventListener("pointerdown", handleClick);
    };
  }, [searchOpen]);

  useEffect(() => {
    const handleScrollState = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScrollState, { passive: true });
    return () => window.removeEventListener("scroll", handleScrollState);
  }, []);

  const openSearch = () => {
    setSearchOpen(true);
    // focus after the width transition starts, so the caret lands in the visible field
    setTimeout(() => inputRef.current?.focus(), 60);
  };

  const goToResult = (item) => {
    closeSearch();
    const meta = TYPE_META[item.media_type];
    if (meta) { navigate(meta.route(item.id)); window.scrollTo({ top: 0 }); }
  };

  const seeAll = () => {
    if (!query.trim()) return;
    navigate(`/search?q=${encodeURIComponent(query.trim())}`);
    closeSearch();
  };

  const searching = query.trim() !== "" && searchResults.q !== query.trim();
  const groups = searchResults.q === query.trim() ? searchResults.groups : null;
  const hasResults = groups && Object.values(groups).some((arr) => arr.length > 0);

  return (
    <nav aria-label="Main" className="fixed top-0 left-0 w-full px-4 py-3 md:px-8 md:py-[16px] flex justify-between items-center gap-3 z-[1000]">
      {/* Background: dark fade, blurred once the page scrolls */}
      <div
        className={`absolute top-0 left-0 w-full h-[140%] -z-10 transition-all duration-500 pointer-events-none bg-gradient-to-b from-black/95 via-black/50 to-transparent ${scrolled ? "backdrop-blur-xl" : ""}`}
        style={scrolled ? {
          WebkitMaskImage: "linear-gradient(to bottom, black 0%, black 60%, transparent 100%)",
          maskImage: "linear-gradient(to bottom, black 0%, black 60%, transparent 100%)"
        } : {}}
      />

      <Link onClick={handleScroll} to="/" className="text-[1.4rem] lg:text-[1.8rem] font-extrabold text-[var(--text-main)] tracking-[1px] shrink-0 no-underline">
        Cinema<span className="text-[var(--accent-blue)]">TM</span>
      </Link>

      {/* Section links: desktop only (phones and tablets use the bottom tab bar) */}
      <div className="hidden lg:flex gap-[30px] absolute left-1/2 -translate-x-1/2">
        {LINKS.map(({ label, to, end }) => (
          <NavLink key={to} to={to} end={end} onClick={handleScroll}
            className={({ isActive }) => `text-[1rem] font-medium transition-colors duration-300 relative no-underline hover:text-[var(--text-main)] after:content-[''] after:absolute after:h-[2px] after:bg-[var(--accent-blue)] after:-bottom-1 after:left-0 after:transition-all after:duration-300 hover:after:w-full ${isActive ? "text-[var(--text-main)] after:w-full" : "text-[var(--text-muted)] after:w-0"}`}
          >
            {label}
          </NavLink>
        ))}
      </div>

      <div className="flex items-center gap-2 md:gap-3">
        {/* Search: an icon that slides open sideways (home page, desktop only; smaller screens use the Search tab) */}
        {isHome && (
          <div ref={searchRef} className="relative w-11 h-11 hidden lg:block">
            <div
              className={`absolute right-0 top-0 h-11 flex items-center rounded-full overflow-hidden border transition-[width,background-color,border-color] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                searchOpen
                  ? "w-[calc(100vw_-_9.5rem)] sm:w-[300px] bg-black/70 backdrop-blur-xl border-white/20 focus-within:border-[#00c3ff]"
                  : "w-11 bg-transparent border-transparent"
              }`}
            >
              <button
                type="button"
                onClick={searchOpen ? seeAll : openSearch}
                aria-label={searchOpen ? "Show all results" : "Search"}
                aria-expanded={searchOpen}
                className="press shrink-0 w-11 h-11 flex items-center justify-center text-white/80 hover:text-white"
              >
                <IoSearchOutline size={20} aria-hidden="true" />
              </button>
              <input
                ref={inputRef}
                type="search"
                enterKeyHint="search"
                tabIndex={searchOpen ? 0 : -1}
                aria-label="Search movies, shows and people"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") seeAll(); }}
                placeholder="Movies, shows, people…"
                className={`flex-1 min-w-0 bg-transparent border-none outline-none text-white text-[16px] lg:text-[0.9rem] placeholder:text-gray-500 transition-opacity duration-200 ${searchOpen ? "opacity-100" : "opacity-0 pointer-events-none"}`}
              />
              {searchOpen && (
                <button onClick={closeSearch} aria-label="Close search" className="shrink-0 w-10 h-10 flex items-center justify-center text-gray-400 hover:text-white">
                  <IoClose size={18} aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Live results */}
            {searchOpen && query.trim() && (
              <div className="absolute top-[calc(100%+10px)] right-0 w-[calc(100vw_-_9.5rem)] min-w-[280px] sm:w-[400px] max-h-[min(520px,70dvh)] overflow-y-auto overscroll-contain bg-[#0f1117]/95 backdrop-blur-xl border border-white/10 rounded-[18px] shadow-[0_20px_60px_rgba(0,0,0,0.7)] z-[2000] [scrollbar-width:thin] [scrollbar-color:#00c3ff_transparent]">
                {searching ? (
                  <div className="p-3 flex flex-col gap-1" aria-busy="true">
                    <span className="sr-only">Searching…</span>
                    {Array.from({ length: 5 }, (_, i) => (
                      <div key={i} className="flex items-center gap-3 px-3 py-[10px]" aria-hidden="true">
                        <div className="w-[36px] h-[52px] rounded-[6px] skeleton shrink-0" />
                        <div className="flex-1 flex flex-col gap-2">
                          <div className="h-3 w-3/4 rounded skeleton" />
                          <div className="h-3 w-1/3 rounded skeleton" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : !hasResults ? (
                  <div className="py-8 text-center text-gray-500 text-[0.9rem]">
                    No results for "<span className="text-white">{query.trim()}</span>"
                  </div>
                ) : (
                  <div className="p-3 flex flex-col gap-1">
                    {Object.entries(TYPE_META).map(([type, meta]) => {
                      const items = groups?.[type] || [];
                      if (items.length === 0) return null;
                      return (
                        <div key={type}>
                          <div className="flex items-center gap-2 px-3 py-2 mt-1">
                            <span className="text-[0.75rem] font-black text-[#00c3ff] uppercase tracking-[0.2em]">
                              <meta.Icon className="inline mr-1 -mt-0.5" aria-hidden="true" /> {meta.label}s
                            </span>
                            <div className="flex-1 h-[1px] bg-white/5" />
                          </div>
                          {items.slice(0, 4).map((item) => {
                            const title = item.title || item.name || "Unknown";
                            const year  = (item.release_date || item.first_air_date || "").slice(0, 4);
                            const thumb = item.poster_path || item.profile_path;
                            return (
                              <button
                                key={item.id}
                                onClick={() => goToResult(item)}
                                className="w-full flex items-center gap-3 px-3 py-[10px] rounded-[12px] hover:bg-white/[0.06] transition-colors cursor-pointer text-left group/result"
                              >
                                <div className="w-[36px] h-[52px] rounded-[6px] overflow-hidden bg-white/5 border border-white/5 shrink-0 flex items-center justify-center text-white/20">
                                  {thumb ? (
                                    <img src={`https://image.tmdb.org/t/p/w92${thumb}`} alt="" className="w-full h-full object-cover" loading="lazy" />
                                  ) : (
                                    <meta.Icon aria-hidden="true" />
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="text-white text-[0.9rem] font-semibold truncate group-hover/result:text-[#00c3ff] transition-colors">{title}</div>
                                  <div className="text-[0.75rem] text-gray-500 mt-[2px]">{[meta.label, year].filter(Boolean).join(" · ")}</div>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      );
                    })}
                    <button
                      onClick={seeAll}
                      className="mt-1 mx-1 h-11 rounded-[12px] bg-white/[0.05] border border-white/10 text-[0.85rem] font-semibold text-[#00c3ff] hover:bg-white/[0.1]"
                    >
                      See all results for "{query.trim()}"
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Desktop: Log in button */}
        <Link
          onClick={handleScroll}
          to="/authenticate/log-in"
          className="press hidden lg:flex h-10 px-5 items-center rounded-full bg-[var(--accent-blue)] text-white font-semibold text-[0.9rem] no-underline transition-colors hover:bg-[var(--accent-hover)]"
        >
          Log in
        </Link>

        {/* Smaller screens: menu icon with the account links */}
        <div ref={menuRef} className="relative lg:hidden">
          <button
            onClick={() => setMenuOpen((o) => !o)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="account-menu"
            className="press w-11 h-11 flex items-center justify-center rounded-full bg-white/[0.06] border border-white/10 text-white hover:bg-white/10"
          >
            {menuOpen ? <IoClose size={22} aria-hidden="true" /> : <IoMenu size={22} aria-hidden="true" />}
          </button>
          {menuOpen && (
            <div
              id="account-menu"
              className="absolute right-0 top-[calc(100%+8px)] w-56 p-1.5 rounded-2xl bg-[rgb(18,20,27)] border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.65)] animate-[dropdownIn_140ms_ease-out] origin-top-right"
            >
              <Link
                to="/authenticate/log-in"
                onClick={() => setMenuOpen(false)}
                className="press flex items-center gap-3 h-11 px-3 rounded-xl text-white font-semibold no-underline hover:bg-white/[0.08]"
              >
                <IoLogInOutline size={19} className="text-[#00c3ff]" aria-hidden="true" /> Log in
              </Link>
              <Link
                to="/authenticate/register"
                onClick={() => setMenuOpen(false)}
                className="press flex items-center gap-3 h-11 px-3 rounded-xl text-white/85 no-underline hover:bg-white/[0.08]"
              >
                <IoPersonAddOutline size={18} className="text-white/60" aria-hidden="true" /> Sign up
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}

export default NavBar;
