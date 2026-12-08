import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { IoChevronDown, IoCheckmark } from "react-icons/io5";

export interface DropdownOption {
  value: string;
  label: string;
}

interface DropdownProps {
  /** Accessible name, e.g. "Genre". */
  label: string;
  value: string;
  options: readonly DropdownOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
  /** Highlight the button when a non-default value is chosen. */
  active?: boolean;
  /** "pill" (filter rows) or "plain": borderless, bold text, for headers like the season picker. */
  variant?: "pill" | "plain";
  className?: string;
}

interface Position {
  top: number;
  left: number;
  minWidth: number;
  maxHeight: number;
}

const GAP = 6;

/**
 * App-styled replacement for <select>: dark glass button and list (the native option list can't be styled).
 * Keyboard: ↑/↓, Home/End, Enter/Space, Escape, and typing a letter jumps to the next match.
 * The list is portalled and fixed-positioned so scrollable filter rows never clip it.
 */
export default function Dropdown({
  label,
  value,
  options,
  onChange,
  disabled = false,
  active = false,
  variant = "pill",
  className = "",
}: DropdownProps) {
  const id = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const [pos, setPos] = useState<Position | null>(null);

  const selectedIndex = Math.max(0, options.findIndex((o) => o.value === value));
  const selected = options[selectedIndex];

  const place = () => {
    const r = buttonRef.current?.getBoundingClientRect();
    if (!r) return;
    const below = window.innerHeight - r.bottom - GAP - 12;
    const above = r.top - GAP - 12;
    const openUp = below < 200 && above > below;
    const maxHeight = Math.min(320, openUp ? above : below);
    const minWidth = Math.max(r.width, 180);
    const anchorLeft = variant === "plain" ? r.left + r.width / 2 - minWidth / 2 : r.left;
    const left = Math.min(Math.max(8, anchorLeft), window.innerWidth - minWidth - 8);
    setPos({ top: openUp ? r.top - GAP - maxHeight : r.bottom + GAP, left, minWidth, maxHeight });
  };

  const openList = () => {
    if (disabled) return;
    setHighlight(selectedIndex);
    place();
    setOpen(true);
  };

  const close = (focusButton = true) => {
    setOpen(false);
    if (focusButton) buttonRef.current?.focus();
  };

  const choose = (i: number) => {
    const o = options[i];
    if (o && o.value !== value) onChange(o.value);
    close();
  };

  // Keep the list attached to its button while the page or a row scrolls; close on outside press.
  useEffect(() => {
    if (!open) return;
    const reposition = () => place();
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!listRef.current?.contains(t) && !buttonRef.current?.contains(t)) close(false);
    };
    window.addEventListener("resize", reposition);
    window.addEventListener("scroll", reposition, true);
    document.addEventListener("pointerdown", onDown);
    listRef.current?.focus();
    return () => {
      window.removeEventListener("resize", reposition);
      window.removeEventListener("scroll", reposition, true);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  // Keep the highlighted option in view
  useLayoutEffect(() => {
    if (!open) return;
    listRef.current?.querySelector<HTMLElement>(`[data-index="${highlight}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, highlight]);

  const onButtonKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      openList();
    }
  };

  const onListKey = (e: KeyboardEvent<HTMLUListElement>) => {
    const last = options.length - 1;
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setHighlight((h) => Math.min(last, h + 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setHighlight((h) => Math.max(0, h - 1));
        break;
      case "Home":
        e.preventDefault();
        setHighlight(0);
        break;
      case "End":
        e.preventDefault();
        setHighlight(last);
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        choose(highlight);
        break;
      case "Escape":
        e.preventDefault();
        close();
        break;
      case "Tab":
        close(false);
        break;
      default:
        if (e.key.length === 1 && /\S/.test(e.key)) {
          const ch = e.key.toLowerCase();
          const order = [...options.keys()].map((k) => (highlight + 1 + k) % options.length);
          const hit = order.find((i) => options[i]?.label.toLowerCase().startsWith(ch));
          if (hit !== undefined) setHighlight(hit);
        }
    }
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? `${id}-list` : undefined}
        aria-label={`${label}: ${selected?.label ?? ""}`}
        onClick={() => (open ? close() : openList())}
        onKeyDown={onButtonKey}
        className={`press shrink-0 inline-flex items-center gap-2 whitespace-nowrap transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
          variant === "plain"
            ? `h-10 px-3 rounded-xl text-[1rem] font-bold text-white hover:bg-white/[0.08] ${open ? "bg-white/[0.08]" : ""}`
            : `h-11 pl-4 pr-3 rounded-full border text-[0.9rem] font-medium ${
                active
                  ? "bg-[#00c3ff]/10 border-[#00c3ff]/40 text-[#00c3ff]"
                  : "bg-white/[0.06] border-white/10 text-white hover:bg-white/[0.1]"
              } ${open ? "border-[#00c3ff]" : ""}`
        } ${className}`}
      >
        <span className="truncate max-w-[12rem]">{selected?.label}</span>
        <IoChevronDown
          size={14}
          aria-hidden="true"
          className={`shrink-0 opacity-70 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open &&
        pos &&
        createPortal(
          <ul
            ref={listRef}
            id={`${id}-list`}
            role="listbox"
            tabIndex={-1}
            aria-label={label}
            aria-activedescendant={`${id}-opt-${highlight}`}
            onKeyDown={onListKey}
            style={{ top: pos.top, left: pos.left, minWidth: pos.minWidth, maxHeight: pos.maxHeight }}
            className="fixed z-[3000] overflow-y-auto overscroll-contain py-1.5 rounded-2xl bg-[rgb(18,20,27)] border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.65)] outline-none animate-[dropdownIn_140ms_ease-out] [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.2)_transparent]"
          >
            {options.map((o, i) => {
              const isSelected = i === selectedIndex;
              return (
                <li
                  key={o.value}
                  id={`${id}-opt-${i}`}
                  data-index={i}
                  role="option"
                  aria-selected={isSelected}
                  onPointerEnter={() => setHighlight(i)}
                  onClick={() => choose(i)}
                  className={`mx-1.5 px-3 h-10 flex items-center justify-between gap-4 rounded-xl text-[0.9rem] cursor-pointer select-none ${
                    i === highlight ? "bg-white/[0.08]" : ""
                  } ${isSelected ? "text-[#00c3ff] font-semibold" : "text-white/85"}`}
                >
                  <span className="truncate">{o.label}</span>
                  {isSelected && <IoCheckmark size={15} aria-hidden="true" className="shrink-0" />}
                </li>
              );
            })}
          </ul>,
          document.body,
        )}
    </>
  );
}
