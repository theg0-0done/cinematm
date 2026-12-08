import { useSyncExternalStore } from "react";

/** Tailwind's `md` breakpoint. Used to mount only one of the mobile/desktop layouts. */
export const DESKTOP_QUERY = "(min-width: 768px)";

/** True while the media query matches; re-renders when it changes. */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
