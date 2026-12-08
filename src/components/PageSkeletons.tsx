/**
 * Grey placeholder blocks shaped like each page, shown while its data loads (instead of a spinner),
 * so the layout is visible straight away and nothing jumps when the content arrives.
 */

const Block = ({ className = "" }: { className?: string }) => <div className={`skeleton ${className}`} aria-hidden="true" />;

/** A row of poster cards (used on actor pages and as "loading more" in grids). */
export function PosterCardsSkeleton({ count = 6, grid = false }: { count?: number; grid?: boolean }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={`flex flex-col gap-2 ${grid ? "" : "w-[150px] md:w-[160px] shrink-0"}`} aria-hidden="true">
          <Block className="aspect-[2/3] rounded-[10px]" />
          <Block className="h-3 w-3/4 rounded" />
          <Block className="h-3 w-1/3 rounded" />
        </div>
      ))}
    </>
  );
}

/** Actor page: department, big name, career stats, portrait, then a credits row. */
export function ActorPageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="min-h-screen bg-[#050505] text-white overflow-x-hidden">
      <section className="relative min-h-[85vh] w-full flex items-center pt-24 pb-12">
        <div className="relative z-10 max-w-[1200px] mx-auto w-full px-[5%] flex flex-col lg:flex-row items-center lg:items-end gap-12">
          <div className="flex-1 w-full flex flex-col items-center lg:items-start gap-6">
            <Block className="h-4 w-28 rounded-full" />
            <Block className="h-14 md:h-20 w-[80%] md:w-[520px] rounded-xl" />
            <Block className="h-14 md:h-20 w-[55%] md:w-[360px] rounded-xl" />
            <div className="flex gap-10 mt-2">
              {Array.from({ length: 3 }, (_, i) => (
                <div key={i} className="flex flex-col gap-2 items-center lg:items-start">
                  <Block className="h-9 w-16 rounded-lg" />
                  <Block className="h-3 w-24 rounded" />
                </div>
              ))}
            </div>
          </div>
          <Block className="w-[280px] md:w-[350px] aspect-[3/4] rounded-2xl shrink-0" />
        </div>
      </section>
      <div className="max-w-[1200px] mx-auto px-[5%] pb-16 flex flex-col gap-6">
        <Block className="h-7 w-48 rounded-lg" />
        <div className="flex flex-col gap-2">
          <Block className="h-4 w-full rounded" />
          <Block className="h-4 w-full rounded" />
          <Block className="h-4 w-[70%] rounded" />
        </div>
        <Block className="h-7 w-40 rounded-lg mt-4" />
        <div className="flex gap-3 overflow-hidden">
          <PosterCardsSkeleton count={7} />
        </div>
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}

/** Collection page: poster, label, title, meta and overview, then the films grid. */
export function CollectionPageSkeleton() {
  return (
    <section aria-busy="true" aria-label="Loading" className="relative min-h-screen text-white overflow-x-hidden">
      <div className="relative z-10 max-w-[1200px] mx-auto px-[5%] pt-[140px] pb-[80px] flex flex-col gap-[20px]">
        <div className="flex flex-col md:flex-row gap-10 items-start md:items-end">
          <Block className="w-[180px] aspect-[2/3] rounded-[14px] shrink-0" />
          <div className="flex-1 w-full flex flex-col gap-4">
            <Block className="h-3 w-24 rounded-full" />
            <Block className="h-12 md:h-16 w-[80%] md:w-[480px] rounded-xl" />
            <Block className="h-4 w-40 rounded-full" />
            <Block className="h-4 w-full max-w-[700px] rounded" />
            <Block className="h-4 w-[85%] max-w-[600px] rounded" />
          </div>
        </div>
        <div className="w-full h-[1px] bg-white/10" />
        <Block className="h-7 w-72 rounded-lg mb-4" />
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 md:gap-4">
          <PosterCardsSkeleton count={10} grid />
        </div>
      </div>
      <span className="sr-only">Loading…</span>
    </section>
  );
}
