import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/** When the URL ends in #watch (Play/Resume from the home page), scroll to the player once the page has loaded. */
export function useScrollToWatch(ready: boolean): void {
  const { hash, pathname } = useLocation();
  useEffect(() => {
    if (!ready || hash !== "#watch") return;
    // Wait a frame so the player's section is laid out.
    const frame = window.requestAnimationFrame(() => {
      document.getElementById("watch")?.scrollIntoView({ block: "start" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [ready, hash, pathname]);
}
