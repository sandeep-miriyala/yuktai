// The site's two styles: "chat" (Ask first: the home page opens on an empty
// question box) and "classic" (the usual docs home). The visitor switches in
// the header; the choice is kept in this browser. ?style=chat|classic in the
// address wins, for sharing a link in one style.

import { useCallback, useSyncExternalStore } from "react";

export type SiteStyle = "chat" | "classic";

/** What a first visit sees. */
export const DEFAULT_STYLE: SiteStyle = "chat";

const KEY = "yuktai-site-style";
const listeners = new Set<() => void>();

function read(): SiteStyle {
  try {
    const fromUrl = new URLSearchParams(window.location.search).get("style");
    if (fromUrl === "chat" || fromUrl === "classic") return fromUrl;
    const saved = localStorage.getItem(KEY);
    if (saved === "chat" || saved === "classic") return saved;
  } catch {
    /* storage blocked: the default */
  }
  return DEFAULT_STYLE;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function useSiteStyle() {
  const style = useSyncExternalStore(subscribe, read, () => DEFAULT_STYLE);
  const setStyle = useCallback((next: SiteStyle) => {
    try {
      localStorage.setItem(KEY, next);
      const url = new URL(window.location.href);
      if (url.searchParams.has("style")) {
        url.searchParams.delete("style");
        window.history.replaceState(null, "", url);
      }
    } catch {
      /* not remembered, still switched for this page */
    }
    listeners.forEach((l) => l());
  }, []);
  return { style, setStyle };
}
