import { useParams, Link } from "react-router-dom";
import { FaStar, FaPlay, FaGlobe, FaTv } from "react-icons/fa";
import { TbFolderPlus, TbFolderMinus } from "react-icons/tb";
import { IoIosArrowBack, IoIosArrowForward } from "react-icons/io";
import MovieCard from "../components/MovieCard";
import ReviewsSection from "../components/ReviewsSection";
import GallerySection from "../components/GallerySection";
import TitlePageSkeleton from "../components/TitlePageSkeleton";
import ImdbBadge from "../components/ImdbBadge";
import StreamEpisodesSection from "../components/StreamEpisodesSection";
import { useState, useEffect, useContext, useRef } from "react";
import { CinemaContext } from "../context/CinemaContext";
import { useMediaQuery, DESKTOP_QUERY } from "../hooks/useMediaQuery";
import { useScrollToWatch } from "../hooks/useScrollToWatch";
import { resumeLabel } from "../lib/watchHistory";
import TitleActions from "../components/TitleActions";

const SectionTitle = ({ children }) => (
  <h2 className="text-[1.2rem] lg:text-[1.8rem] font-bold mb-[20px] text-white">{children}</h2>
);



function ShowPage() {
  const [showData, setShowData] = useState(null);
  const { id } = useParams();
  const { setWatchlist, watchlist, addRecentlyWatched, recentlyWatched, watched, toggleWatched } = useContext(CinemaContext);
  const castRef    = useRef(null);
  const similarRef = useRef(null);
  const recsRef    = useRef(null);
  // Only the visible layout mounts its player: hidden iframes still load the stream and its ads.
  const isDesktop  = useMediaQuery(DESKTOP_QUERY);
  useScrollToWatch(Boolean(showData));

  const scroll = (ref, dir) => ref.current?.scrollBy({ left: dir === "left" ? -ref.current.clientWidth * 0.8 : ref.current.clientWidth * 0.8, behavior: "smooth" });

  useEffect(() => {
    const fetchShow = async () => {
      try {
        const apiKey = import.meta.env.VITE_TMDB_API_KEY;
        const res = await fetch(
          `https://api.themoviedb.org/3/tv/${id}?api_key=${apiKey}&append_to_response=videos,images,reviews,similar,recommendations,aggregate_credits,external_ids,keywords,content_ratings`
        );
        if (!res.ok) throw new Error("fetch failed");
        const data = await res.json();

        const enrichedData = {
          ...data,
          media_type: "tv",
          similar:         { ...data.similar,         results: data.similar?.results?.map(m => ({ ...m, media_type: "tv" })) || [] },
          recommendations: { ...data.recommendations, results: data.recommendations?.results?.map(m => ({ ...m, media_type: "tv" })) || [] },
        };
        setShowData(enrichedData);
        addRecentlyWatched({
          id: enrichedData.id,
          title: enrichedData.name, // Note: TV shows use 'name' instead of 'title'
          poster_path: enrichedData.poster_path,
          backdrop_path: enrichedData.backdrop_path,
          media_type: "tv"
        });
      } catch (e) { console.error(e); }
    };
    if (id) fetchShow();
    window.scrollTo(0, 0);
  }, [id]);

  if (!showData) return <TitlePageSkeleton />; // grey blocks shaped like the page while it loads

  const showLangName = new Intl.DisplayNames(["en"], { type: "language" }).of(showData.original_language);

  const trailerVideo = showData.videos?.results?.find(v => v.type.toLowerCase() === "trailer");
  const trailerKey   = trailerVideo?.key || showData.videos?.results?.[0]?.key;
  const trailerTitle = trailerVideo?.name || null;

  const inWatchlist = watchlist.some(m => m.id === showData.id);
  const toggleWatchlist = () => setWatchlist(prev =>
    inWatchlist ? prev.filter(item => item.id !== showData.id) : [...prev, { id: showData.id, media_type: "tv" }]
  );

  const creators       = showData.created_by?.map(c => c.name).join(", ");
  const showLogo       = showData.images?.logos?.find(l => l.iso_639_1 === "en")?.file_path || showData.images?.logos?.[0]?.file_path;
  const imdbId         = showData.external_ids?.imdb_id || null;
  const epRuntime      = showData.episode_run_time?.[0] || null;
  const primaryNetwork = showData.networks?.[0] || null;
  const savedEntry = recentlyWatched.find(e => e.id === showData.id && e.media_type === "tv");
  const actions = (align) => (
    <TitleActions
      title={showData.name}
      trailerKey={trailerKey}
      resume={resumeLabel(savedEntry)}
      inWatchlist={inWatchlist}
      onToggleWatchlist={toggleWatchlist}
      isWatched={watched.some(w => w.id === showData.id && w.media_type === "tv")}
      onToggleWatched={() => toggleWatched(showData.id, "tv")}
      align={align}
    />
  );


  return (
    <section className="relative min-h-screen w-full bg-transparent text-white pt-[80px] overflow-x-hidden">
      {showData.backdrop_path && (
        <div className="absolute top-0 left-0 w-full h-[60vh] md:h-[600px] bg-cover bg-top bg-no-repeat opacity-40 md:opacity-40 opacity-60 z-0 [mask-image:linear-gradient(to_bottom,rgba(0,0,0,1)_40%,rgba(0,0,0,0)_100%)] [-webkit-mask-image:linear-gradient(to_bottom,rgba(0,0,0,1)_40%,rgba(0,0,0,0)_100%)]"
          style={{ backgroundImage: `url(https://image.tmdb.org/t/p/w1280${showData.backdrop_path})` }}/>
      )}

      <div className="relative z-10 w-full mx-auto md:max-w-[1200px] px-[2%] pt-[50vh] md:pt-[200px] pb-[40px] flex flex-col md:gap-[36px]">
        {/* ── MOBILE LAYOUT (md:hidden) ── */}
        <div className="md:hidden flex flex-col gap-6 relative z-10 px-[2%] w-full mt-[-60px]">
          {/* Title, tags */}
          <div className="flex flex-col items-center text-center gap-3">
             {showLogo 
              ? <img 
                  src={`https://image.tmdb.org/t/p/w500${showLogo}`} 
                  alt={showData.name} 
                  className="max-w-[60%] max-h-[180px] object-contain drop-shadow-[0_0_30px_rgba(0,0,0,0.5)] mb-2"
                /> 
              : <h1 className="text-[2.2rem] font-extrabold leading-[1.1] text-white drop-shadow-lg">{showData.name}</h1>
            }
            <div className="flex items-center justify-center gap-2 text-[0.85rem] text-gray-300 font-medium">
              {[
                showData.vote_average > 0 && (
                  <span key="rating" className="text-[#ffd700] flex items-center gap-1">
                    <FaStar size={12}/> {showData.vote_average.toFixed(1)}
                  </span>
                ),
                showData.first_air_date && <span key="year">{showData.first_air_date.split("-")[0]}</span>,
                epRuntime && <span key="runtime">{epRuntime} min</span>,
                showLangName && <span key="lang">{showLangName}</span>
              ].filter(Boolean).reduce((prev, curr, i) => [
                prev,
                <span key={`sep-${i}`} className="text-gray-500">•</span>,
                curr
              ])}
            </div>
            <div className="flex w-full overflow-x-auto justify-center gap-2 mt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {showData.genres?.map(g => <span key={g.id} className="text-[0.7rem] px-3 py-[4px] bg-white/10 border border-white/10 rounded-full text-gray-300 tracking-wider uppercase font-semibold shrink-0">{g.name}</span>)}
            </div>
          </div>

          <p className="text-[0.95rem] text-gray-300 leading-relaxed text-center line-clamp-4 px-2">{showData.overview}</p>

          <div className="mt-2 mb-4">{actions("center")}</div>

          <div id="watch" className="mt-4 scroll-mt-[80px]">
             {!isDesktop && <StreamEpisodesSection key={showData.id} showId={showData.id} showTitle={showData.name} numberOfSeasons={showData.number_of_seasons} imdbId={showData.external_ids?.imdb_id} />}
          </div>

          {showData.aggregate_credits?.cast?.length > 0 && (
            <div className="mt-4">
              <SectionTitle>Cast</SectionTitle>
              <div className="flex gap-2 overflow-x-auto pb-4 [scrollbar-width:none]">
                {showData.aggregate_credits.cast.filter(c => c.known_for_department === "Acting").slice(0,10).map(actor => actor.profile_path && (
                  <Link key={actor.id} to={`/actor/${actor.id}`} className="flex flex-col gap-2 shrink-0 w-[92px] no-underline">
                    <img src={`https://image.tmdb.org/t/p/w185${actor.profile_path}`} className="w-full h-auto rounded-xl object-cover border border-white/20 shadow-lg"/>
                    <span className="text-[0.7rem] font-bold w-full leading-tight text-white line-clamp-1">{actor.name}</span>
                    <span className="text-[0.75rem] text-gray-500 w-full leading-tight line-clamp-1 w-full">{actor.roles?.[0]?.character}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {showData.images?.backdrops?.length > 0 && (
            <div className="mt-2">
              <SectionTitle>Gallery</SectionTitle>
              <div className="grid grid-cols-2 gap-2">
                {showData.images.backdrops.slice(0, 3).map((img, i) => (
                  <img key={i} src={`https://image.tmdb.org/t/p/w500${img.file_path}`} className={`w-full h-full object-cover rounded-xl border border-white/5 shadow-md ${i===0 ? "col-span-2 aspect-video" : "aspect-[4/3]"}`}/>
                ))}
              </div>
            </div>
          )}

          {showData.similar?.results?.length > 0 && (
             <div className="mt-6">
                <SectionTitle>Similar Shows</SectionTitle>
                <div className="flex gap-4 overflow-x-auto pb-4 [scrollbar-width:none]">
                  {showData.similar.results.slice(0, 10).map(m => m.poster_path && (
                    <div key={m.id} className="w-[130px] shrink-0">
                       <MovieCard movie={m} layout="grid" />
                    </div>
                  ))}
                </div>
             </div>
          )}

          {showData.recommendations?.results?.length > 0 && (
             <div className="mt-4 mb-8">
                <SectionTitle>Recommended For You</SectionTitle>
                <div className="flex gap-4 overflow-x-auto pb-4 [scrollbar-width:none]">
                  {showData.recommendations.results.slice(0, 10).map(m => m.poster_path && (
                    <div key={m.id} className="w-[130px] shrink-0">
                       <MovieCard movie={m} layout="grid" />
                    </div>
                  ))}
                </div>
             </div>
          )}
        </div>

        {/* ── DESKTOP LAYOUT (hidden md:flex) ── */}
        <div className="hidden md:flex flex-col gap-[36px] w-full">

        {/* ── Title ── */}
        <div className="flex flex-col items-center text-center gap-[12px]">
          {showLogo
            ? <img src={`https://image.tmdb.org/t/p/w500${showLogo}`} alt={showData.name} className="max-w-[80%] md:max-w-[450px] max-h-[180px] object-contain drop-shadow-[0_0_30px_rgba(0,0,0,0.5)] mb-2"/>
            : <h1 className="text-[3.5rem] md:text-[2.5rem] font-extrabold m-0 leading-[1.1] text-white drop-shadow-lg">{showData.name}</h1>}
          {showData.tagline && <p className="text-gray-400 italic text-[1rem] m-0">"{showData.tagline}"</p>}
          {showData.vote_average > 0 && (
            <div className="flex items-center gap-[10px] text-[#ffd700] text-[1.1rem] font-bold">
              <FaStar/> {showData.vote_average.toFixed(1)}/10
              <span className="text-gray-500 text-[0.85rem] font-normal">({showData.vote_count?.toLocaleString()} votes)</span>
            </div>
          )}
          <div className="flex flex-wrap justify-center items-center gap-[10px] text-gray-300 text-[0.9rem]">
            {[
              showData.first_air_date && <span key="year">{showData.first_air_date.split("-")[0]} – {showData.last_air_date?.split("-")[0] || "Present"}</span>,
              epRuntime && <span key="runtime">{epRuntime} min / episode</span>,
              showLangName && <span key="lang">{showLangName}</span>,
            ].filter(Boolean).reduce((prev, curr, i) => [
              prev,
              <span key={`sep-${i}`} className="text-gray-600">•</span>,
              curr
            ])}
          </div>
        </div>
        <div className="w-full h-[1px] bg-white/10"/>

        {/* ── Poster + Details ── */}
        <div className="flex flex-col md:flex-row gap-8 lg:gap-10 md:items-stretch">
          <div className="w-full md:w-[260px] lg:w-[280px] shrink-0 flex justify-center md:block">
            {showData.poster_path
              ? <img src={`https://image.tmdb.org/t/p/w500${showData.poster_path}`} alt={showData.name} className="w-[250px] md:w-full rounded-[12px] shadow-[0_10px_30px_rgba(0,0,0,0.8)]"/>
              : <div className="w-[250px] md:w-full aspect-[2/3] bg-[#333] rounded-[12px]"/>}
          </div>

          {/* Details fill the poster's height: info at the top, actions at the bottom */}
          <div className="flex-1 flex flex-col justify-between gap-6 text-center md:text-left">
            <div className="flex flex-col gap-[18px]">
            <div className="hidden text-[0.9rem] text-gray-400 lg:flex flex-col gap-[6px]">
              {creators && <p><span className="font-bold text-white">Created by:</span> {creators}</p>}

              {/* Network pill with logo */}
              {primaryNetwork && (
                <div className="flex items-center gap-2 justify-center md:justify-start">
                  <span className="font-bold text-white">Network:</span>
                  <div className="flex items-center gap-2 px-3 py-[5px] rounded-full bg-white/[0.05] border border-white/10">
                    {primaryNetwork.logo_path
                      ? <img src={`https://image.tmdb.org/t/p/w92${primaryNetwork.logo_path}`} alt={primaryNetwork.name} className="h-[16px] w-auto object-contain brightness-0 invert opacity-70"/>
                      : <span className="text-gray-300 text-[0.8rem]">{primaryNetwork.name}</span>}
                  </div>
                  {showData.networks?.length > 1 && <span className="text-gray-600 text-[0.8rem]">+{showData.networks.length - 1} more</span>}
                </div>
              )}

              {epRuntime && <p><span className="font-bold text-white">Episode Runtime:</span> ~{epRuntime} min / episode</p>}

              {showData.aggregate_credits?.cast?.length > 0 && (
                <p><span className="font-bold text-white">Cast:</span>{" "}
                  {showData.aggregate_credits.cast.filter(c => c.known_for_department === "Acting").slice(0, 5).map(c => c.name).join(", ")}
                </p>
              )}
            </div>

            <p className="text-[1rem] leading-[1.8] text-gray-300">{showData.overview}</p>

            {/* Genre tags */}
            <div className="flex flex-wrap gap-[8px] justify-center md:justify-start">
              {showData.genres?.map(g => <span key={g.id} className="border border-white/30 px-[18px] py-[5px] rounded-full text-[0.85rem] text-gray-300">{g.name}</span>)}
            </div>
            </div>

            {/* Action buttons */}
            <div className="flex flex-col gap-4">
            {actions("start")}
            <div className="flex gap-[12px] justify-center md:justify-start flex-wrap items-center">
              {showData.homepage && <a href={showData.homepage} target="_blank" rel="noreferrer" className="press flex items-center gap-[8px] px-[22px] h-11 rounded-full font-semibold text-[0.9rem] border border-white/20 text-white hover:bg-white/10 transition no-underline"><FaGlobe size={13} aria-hidden="true"/> Official Site</a>}
              <ImdbBadge imdbId={imdbId} variant="title"/>
            </div>
            </div>
          </div>
        </div>

        {/* ── Player and everything below it share one wider column (up to 1480px on large screens) ── */}
        <div className="flex flex-col gap-[36px] lg:w-[min(1480px,calc(100vw_-_4rem))] lg:ml-[calc(50%_-_min(740px,calc(50vw_-_2rem)))]">

        {/* ── Stream & Episodes Section ── */}
        {isDesktop && (
          <div id="watch" className="scroll-mt-[100px]">
          <StreamEpisodesSection
            key={showData.id}
            showId={showData.id}
            showTitle={showData.name}
            numberOfSeasons={showData.number_of_seasons}
            imdbId={showData.external_ids?.imdb_id}
          />
          </div>
        )}

        {/* ── Top Cast ── */}
        {showData.aggregate_credits?.cast?.length > 0 && (
          <div className="relative group">
            <SectionTitle>Top Cast</SectionTitle>
            <div className="relative">
              <button className="absolute -left-4 top-1/2 -translate-y-1/2 z-10 bg-black/50 hover:bg-[#00c3ff] text-white p-3 rounded-full opacity-0 group-hover:opacity-100 transition-all cursor-pointer border border-white/10" onClick={() => scroll(castRef,"left")}><IoIosArrowBack size={20}/></button>
              <div className="flex gap-[16px] overflow-x-auto pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden scroll-smooth" ref={castRef}>
                {showData.aggregate_credits.cast.filter(c => c.known_for_department === "Acting").slice(0,15).map(actor => actor.profile_path && (
                  <Link to={`/actor/${actor.id}`} className="relative shrink-0 w-[180px] rounded-[18px] overflow-hidden group/cast cursor-pointer border border-white/5 transition-all duration-300 hover:border-[#00c3ff]/30 hover:shadow-[0_12px_30px_rgba(0,0,0,0.6)]" key={actor.id}>
                    <img src={`https://image.tmdb.org/t/p/w342${actor.profile_path}`} alt={actor.name} className="w-full h-full object-cover transition-transform duration-700 group-hover/cast:scale-110"/>
                    <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm px-[10px] py-[4px] rounded-[8px] text-[0.75rem] font-bold text-black shadow-lg uppercase tracking-tight">Actor</div>
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0b0c10] via-black/20 to-transparent flex flex-col justify-end p-4">
                      <div className="font-bold text-[0.95rem] text-white leading-tight">{actor.name}</div>
                      <div className="text-gray-400 text-[0.75rem] font-medium mt-1 truncate opacity-80 group-hover/cast:opacity-100 transition-opacity">{actor.roles?.[0]?.character}</div>
                    </div>
                  </Link>
                ))}
              </div>
              <button className="absolute -right-4 top-1/2 -translate-y-1/2 z-10 bg-black/50 hover:bg-[#00c3ff] text-white p-3 rounded-full opacity-0 group-hover:opacity-100 transition-all cursor-pointer border border-white/10" onClick={() => scroll(castRef,"right")}><IoIosArrowForward size={20}/></button>
            </div>
          </div>
        )}

        {/* ── Gallery ── */}
        <GallerySection images={showData.images}/>

        {/* ── Reviews ── */}
        <ReviewsSection reviews={showData.reviews?.results}/>

        {/* ── More Like This ── */}
        {showData.similar?.results?.length > 0 && (
          <div className="relative group">
            <SectionTitle>More Like This</SectionTitle>
            <div className="relative">
              <button className="absolute -left-4 top-1/2 -translate-y-1/2 z-10 bg-black/50 hover:bg-[#00c3ff] text-white p-3 rounded-full opacity-0 group-hover:opacity-100 transition-all cursor-pointer border border-white/10" onClick={() => scroll(similarRef,"left")}><IoIosArrowBack size={20}/></button>
              <div className="flex gap-[20px] overflow-x-auto pb-[12px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden scroll-smooth" ref={similarRef}>
                {showData.similar.results.filter(s => s.poster_path).map((s) => (
                  <div key={s.id} className="min-w-[160px] w-[160px]">
                    <MovieCard movie={s} layout="vertical" />
                  </div>
                ))}
              </div>
              <button className="absolute -right-4 top-1/2 -translate-y-1/2 z-10 bg-black/50 hover:bg-[#00c3ff] text-white p-3 rounded-full opacity-0 group-hover:opacity-100 transition-all cursor-pointer border border-white/10" onClick={() => scroll(similarRef,"right")}><IoIosArrowForward size={20}/></button>
            </div>
          </div>
        )}

        {/* ── Recommended For You ── */}
        {showData.recommendations?.results?.length > 0 && (
          <div className="relative group">
            <SectionTitle>Recommended For You</SectionTitle>
            <div className="relative">
              <button className="absolute -left-4 top-1/2 -translate-y-1/2 z-10 bg-black/50 hover:bg-[#00c3ff] text-white p-3 rounded-full opacity-0 group-hover:opacity-100 transition-all cursor-pointer border border-white/10" onClick={() => scroll(recsRef,"left")}><IoIosArrowBack size={20}/></button>
              <div className="flex gap-[20px] overflow-x-auto pb-[12px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden scroll-smooth" ref={recsRef}>
                {showData.recommendations.results.filter(s => s.poster_path).map((s) => (
                  <div key={s.id} className="min-w-[160px] w-[160px]">
                    <MovieCard movie={s} layout="vertical" />
                  </div>
                ))}
              </div>
              <button className="absolute -right-4 top-1/2 -translate-y-1/2 z-10 bg-black/50 hover:bg-[#00c3ff] text-white p-3 rounded-full opacity-0 group-hover:opacity-100 transition-all cursor-pointer border border-white/10" onClick={() => scroll(recsRef,"right")}><IoIosArrowForward size={20}/></button>
            </div>
          </div>
        )}
        </div>
      </div>
        </div>
    </section>
  );
}

export default ShowPage;
