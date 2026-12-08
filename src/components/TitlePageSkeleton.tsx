/**
 * Grey placeholder of a movie/show page (title, meta, poster, details, actions, player) shown while
 * the data loads, laid out like the real page so nothing jumps when it arrives.
 */
export default function TitlePageSkeleton() {
  return (
    <section aria-busy="true" aria-label="Loading" className="relative min-h-screen w-full text-white pt-[80px] overflow-x-hidden">
      {/* Backdrop area */}
      <div
        className="absolute top-0 left-0 w-full h-[60vh] md:h-[600px] skeleton"
        style={{
          maskImage: "linear-gradient(to bottom, black 30%, transparent 100%)",
          WebkitMaskImage: "linear-gradient(to bottom, black 30%, transparent 100%)",
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full mx-auto md:max-w-[1200px] px-4 pt-[44vh] md:pt-[200px] pb-10 flex flex-col gap-8" aria-hidden="true">
        {/* Title, rating, meta */}
        <div className="flex flex-col items-center gap-3">
          <div className="h-12 md:h-16 w-[70%] md:w-[420px] rounded-xl skeleton" />
          <div className="h-5 w-[140px] rounded-full skeleton" />
          <div className="h-4 w-[220px] rounded-full skeleton" />
        </div>

        <div className="hidden md:block w-full h-px bg-white/10" />

        {/* Poster + details */}
        <div className="flex flex-col md:flex-row gap-8 md:items-stretch">
          <div className="w-[220px] md:w-[260px] lg:w-[280px] aspect-[2/3] mx-auto md:mx-0 shrink-0 rounded-[12px] skeleton" />
          <div className="flex-1 flex flex-col justify-between gap-6">
            <div className="flex flex-col gap-3">
              <div className="h-4 w-[60%] rounded skeleton" />
              <div className="h-4 w-[45%] rounded skeleton" />
              <div className="h-4 w-full rounded skeleton mt-3" />
              <div className="h-4 w-full rounded skeleton" />
              <div className="h-4 w-[85%] rounded skeleton" />
              <div className="flex gap-2 mt-3">
                <div className="h-8 w-20 rounded-full skeleton" />
                <div className="h-8 w-24 rounded-full skeleton" />
                <div className="h-8 w-16 rounded-full skeleton" />
              </div>
            </div>
            <div className="flex items-center gap-3 justify-center md:justify-start">
              <div className="h-12 w-[120px] rounded-full skeleton" />
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="h-12 w-12 rounded-full skeleton" />
              ))}
            </div>
          </div>
        </div>

        {/* Player */}
        <div className="flex flex-col gap-3">
          <div className="flex justify-between items-end">
            <div className="h-7 w-[180px] rounded skeleton" />
            <div className="hidden sm:flex gap-2">
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="h-9 w-20 rounded-full skeleton" />
              ))}
            </div>
          </div>
          <div className="w-full aspect-video rounded-xl skeleton" />
        </div>
      </div>
      <span className="sr-only">Loading…</span>
    </section>
  );
}
