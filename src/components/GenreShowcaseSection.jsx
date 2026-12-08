import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { IoIosArrowBack, IoIosArrowForward } from "react-icons/io";
import { FiChevronRight } from "react-icons/fi";
import { pickUniquePosters } from "../lib/uniquePicks";

const API_KEY = import.meta.env.VITE_TMDB_API_KEY;

const GENRES = [
  { id: 28,    name: "Action"          },
  { id: 12,    name: "Adventure"       },
  { id: 35,    name: "Comedy"          },
  { id: 80,    name: "Crime"           },
  { id: 18,    name: "Drama"           },
  { id: 27,    name: "Horror"          },
  { id: 10749, name: "Romance"         },
  { id: 14,    name: "Fantasy"         },
  { id: 878,   name: "Science Fiction" },
  { id: 53,    name: "Thriller"        },
  { id: 16,    name: "Animation"       },
  { id: 99,    name: "Documentary"     },
];

function GenreCard({ genre, posters }) {
  const loaded = posters !== null;
  return (
    <Link
      to={`/movies?genre_id=${genre.id}&genre_name=${encodeURIComponent(genre.name)}`}
      onClick={() => window.scrollTo({ top: 0 })}
      className="press relative flex-shrink-0 w-[220px] h-[260px] md:w-[280px] md:h-[320px] rounded-2xl overflow-hidden cursor-pointer border border-white/[0.08] bg-[#0f1117]/80 transition-[border-color,box-shadow] duration-300 hover:border-white/25 hover:shadow-[0_0_24px_rgba(255,255,255,0.08)] group/card no-underline snap-start"
    >
      {/* 2×2 poster grid */}
      <div className="absolute inset-0 grid grid-cols-2 gap-px">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="overflow-hidden bg-white/5">
            {!loaded ? (
              <div className="w-full h-full skeleton" />
            ) : posters[i] ? (
              <img
                src={`https://image.tmdb.org/t/p/w185${posters[i]}`}
                alt=""
                className="w-full h-full object-cover transition-transform duration-500 group-hover/card:scale-105"
                loading="lazy"
                decoding="async"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-white/15 text-4xl font-black">
                {genre.name[0]}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="absolute inset-x-0 bottom-0 h-[48%] bg-gradient-to-t from-black via-black/75 to-transparent pointer-events-none" />

      <div className="absolute bottom-0 inset-x-0 p-4 flex items-end justify-between">
        <span className="text-white font-bold text-[1.05rem] leading-tight drop-shadow">{genre.name}</span>
        <span className="w-8 h-8 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-white backdrop-blur-sm group-hover/card:bg-[#00c3ff] group-hover/card:border-[#00c3ff] transition-colors">
          <FiChevronRight size={16} aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}

/** Genre cards; each card shows posters the earlier cards haven't used (no repeats across genres). */
function GenreShowcaseSection() {
  const scrollRef = useRef(null);
  const [posters, setPosters] = useState(null); // null = loading

  useEffect(() => {
    let cancelled = false;
    Promise.all(
      GENRES.map((g) =>
        fetch(`https://api.themoviedb.org/3/discover/movie?api_key=${API_KEY}&with_genres=${g.id}&sort_by=popularity.desc&page=1`)
          .then((r) => r.json())
          .then((d) => d.results || [])
          .catch(() => [])
      )
    ).then((lists) => {
      if (!cancelled) setPosters(pickUniquePosters(lists, 4));
    });
    return () => { cancelled = true; };
  }, []);

  const scroll = (dir) => scrollRef.current?.scrollBy({ left: dir === "left" ? -300 : 300, behavior: "smooth" });

  return (
    <section aria-label="Genres" className="px-4 md:px-8 py-10 md:py-14 overflow-hidden">
      <div className="flex items-start justify-between mb-6 md:mb-8 gap-4">
        <div>
          <h2 className="text-[1.25rem] lg:text-[1.75rem] font-bold text-white mb-2 leading-tight">Genres without boundaries</h2>
          <p className="text-sm text-gray-400 max-w-md leading-relaxed">
            Discover hidden gems and unforgettable experiences, organized to help you find the perfect film in seconds.
          </p>
        </div>
        <div className="hidden md:flex gap-2 shrink-0 mt-1">
          <button onClick={() => scroll("left")} aria-label="Scroll genres left" className="press w-11 h-11 rounded-full border border-white/15 bg-white/5 flex items-center justify-center text-white hover:bg-[#00c3ff] hover:border-[#00c3ff] transition-colors">
            <IoIosArrowBack size={18} aria-hidden="true" />
          </button>
          <button onClick={() => scroll("right")} aria-label="Scroll genres right" className="press w-11 h-11 rounded-full border border-white/15 bg-white/5 flex items-center justify-center text-white hover:bg-[#00c3ff] hover:border-[#00c3ff] transition-colors">
            <IoIosArrowForward size={18} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div ref={scrollRef} className="flex gap-3 md:gap-4 overflow-x-auto pb-3 snap-x snap-mandatory scroll-px-4 md:scroll-px-8 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
        {GENRES.map((genre, i) => <GenreCard key={genre.id} genre={genre} posters={posters ? posters[i] : null} />)}
      </div>
    </section>
  );
}

export default GenreShowcaseSection;
