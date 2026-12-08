import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { IoClose } from "react-icons/io5";

interface TrailerModalProps {
  open: boolean;
  onClose: () => void;
  videoKey: string;
  title: string;
}

/** Plays a YouTube trailer over the page instead of sending the viewer to YouTube in a new tab. */
export default function TrailerModal({ open, onClose, videoKey, title }: TrailerModalProps) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
      previouslyFocused?.focus(); // back to the Trailer button
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[2500] flex items-center justify-center p-4 md:p-10" role="dialog" aria-modal="true" aria-label={`${title} trailer`}>
      <div className="absolute inset-0 bg-black/85 backdrop-blur-sm animate-[overlayIn_200ms_ease-out]" onClick={onClose} />
      <div className="relative w-full max-w-[1100px] animate-[trailerIn_250ms_cubic-bezier(0.32,0.72,0,1)]">
        <button
          ref={closeRef}
          onClick={onClose}
          aria-label="Close trailer"
          className="press absolute -top-12 right-0 w-11 h-11 rounded-full bg-white/10 border border-white/20 text-white flex items-center justify-center hover:bg-white/20"
        >
          <IoClose size={22} aria-hidden="true" />
        </button>
        <div className="w-full aspect-video rounded-xl overflow-hidden bg-black shadow-[0_30px_80px_rgba(0,0,0,0.8)]">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoKey)}?autoplay=1&rel=0`}
            title={`${title} trailer`}
            className="w-full h-full border-none"
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
            allowFullScreen
          />
        </div>
      </div>
    </div>,
    document.body,
  );
}
