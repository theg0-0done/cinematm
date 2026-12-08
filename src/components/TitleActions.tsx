import { useState, type ReactNode } from "react";
import { FaPlay, FaPlus, FaCheck, FaFilm, FaEye, FaShareAlt } from "react-icons/fa";
import TrailerModal from "./TrailerModal";

interface TitleActionsProps {
  title: string;
  trailerKey?: string | null;
  /** e.g. "S1 · E5 · 12 min left": the main button becomes Resume. */
  resume: string | null;
  inWatchlist: boolean;
  onToggleWatchlist: () => void;
  isWatched: boolean;
  onToggleWatched: () => void;
  align?: "center" | "start";
}

/** Scroll to the player (the element with id="watch"). */
export function scrollToPlayer() {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.getElementById("watch")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
}

/** Round icon button beside Play; its name shows as a tooltip and is read out by screen readers. */
function IconAction({
  label,
  pressed,
  onClick,
  children,
}: {
  label: string;
  pressed?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={pressed}
      aria-label={label}
      title={label}
      className={`press shrink-0 w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center border transition-colors ${
        pressed ? "bg-[#00c3ff] border-[#00c3ff] text-white" : "bg-white/[0.08] border-white/15 text-white hover:bg-white/[0.15]"
      }`}
    >
      {children}
    </button>
  );
}

/**
 * Title page actions (Apple TV / Plex style): one main Play/Resume button that goes to the player,
 * then Watchlist · Trailer · Watched · Share as labelled icon buttons.
 */
export default function TitleActions({
  title,
  trailerKey,
  resume,
  inWatchlist,
  onToggleWatchlist,
  isWatched,
  onToggleWatched,
  align = "start",
}: TitleActionsProps) {
  const [trailerOpen, setTrailerOpen] = useState(false);
  const [shareStatus, setShareStatus] = useState("");

  const share = async () => {
    const url = window.location.href.split("#")[0];
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setShareStatus("Link copied");
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return; // closed the share sheet
      setShareStatus("Couldn't copy the link");
    }
    window.setTimeout(() => setShareStatus(""), 2500);
  };

  const justify = align === "center" ? "justify-center" : "justify-start";

  return (
    <div className="flex flex-col gap-1">
      {/* Play/Resume with the other actions on the same row */}
      <div className={`flex flex-wrap items-center gap-2 sm:gap-3 ${justify}`}>
        <button
          onClick={scrollToPlayer}
          className="press flex items-center justify-center gap-3 bg-white text-[#080810] pl-5 pr-6 h-12 rounded-full font-bold text-[1rem] hover:bg-white/90 shrink-0"
        >
          <FaPlay size={13} aria-hidden="true" />
          {resume ? (
            <span className="flex flex-col items-start leading-tight">
              <span>Resume</span>
              <span className="text-[0.7rem] font-semibold text-black/60 max-w-[6.5rem] sm:max-w-[9rem] truncate">{resume}</span>
            </span>
          ) : (
            "Play"
          )}
        </button>
        <IconAction label={inWatchlist ? "In watchlist" : "Add to watchlist"} pressed={inWatchlist} onClick={onToggleWatchlist}>
          {inWatchlist ? <FaCheck size={15} aria-hidden="true" /> : <FaPlus size={15} aria-hidden="true" />}
        </IconAction>
        {trailerKey && (
          <IconAction label="Watch trailer" onClick={() => setTrailerOpen(true)}>
            <FaFilm size={15} aria-hidden="true" />
          </IconAction>
        )}
        <IconAction label={isWatched ? "Watched" : "Mark as watched"} pressed={isWatched} onClick={onToggleWatched}>
          <FaEye size={16} aria-hidden="true" />
        </IconAction>
        <IconAction label="Share" onClick={share}>
          <FaShareAlt size={15} aria-hidden="true" />
        </IconAction>
      </div>
      <span role="status" aria-live="polite" className={`text-[0.8rem] text-[#00c3ff] min-h-[1.2em] flex ${justify}`}>
        {shareStatus}
      </span>

      {trailerKey && (
        <TrailerModal open={trailerOpen} onClose={() => setTrailerOpen(false)} videoKey={trailerKey} title={title} />
      )}
    </div>
  );
}
