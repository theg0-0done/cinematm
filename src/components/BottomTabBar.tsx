import { NavLink } from "react-router-dom";
import type { IconType } from "react-icons";
import { IoHome, IoHomeOutline, IoFilm, IoFilmOutline, IoTv, IoTvOutline, IoSearch, IoSearchOutline, IoBookmark, IoBookmarkOutline } from "react-icons/io5";

const TABS: { to: string; label: string; Icon: IconType; ActiveIcon: IconType; end?: boolean }[] = [
  { to: "/", label: "Home", Icon: IoHomeOutline, ActiveIcon: IoHome, end: true },
  { to: "/movies", label: "Movies", Icon: IoFilmOutline, ActiveIcon: IoFilm },
  { to: "/tv-shows", label: "TV Shows", Icon: IoTvOutline, ActiveIcon: IoTv },
  { to: "/search", label: "Search", Icon: IoSearchOutline, ActiveIcon: IoSearch },
  { to: "/watchlist", label: "Watchlist", Icon: IoBookmarkOutline, ActiveIcon: IoBookmark },
];

/** Phone and tablet navigation: five tabs at the bottom, within thumb reach, clear of the home indicator. */
export default function BottomTabBar() {
  return (
    <nav
      aria-label="Sections"
      className="lg:hidden fixed inset-x-0 bottom-0 z-[1000] pb-safe bg-[#0b0c12]/80 backdrop-blur-xl backdrop-saturate-150 border-t border-white/[0.08]"
    >
      <ul className="grid grid-cols-5">
        {TABS.map(({ to, label, Icon, ActiveIcon, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              onClick={() => window.scrollTo({ top: 0 })}
              className={({ isActive }) =>
                `press flex flex-col items-center justify-center gap-0.5 h-[58px] no-underline text-[0.7rem] font-medium ${
                  isActive ? "text-[#00c3ff]" : "text-white/60"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive ? <ActiveIcon size={22} aria-hidden="true" /> : <Icon size={22} aria-hidden="true" />}
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
