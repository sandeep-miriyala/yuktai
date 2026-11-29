// The site's own pages, read once per visit in the browser and cut into sections.
// Used by Help 24×7 (find a topic) and Ask YuktAI (answers from the docs).
// The service worker keeps the pages, so after one visit this works offline.

import { asset } from "@/lib/base";
import { GUIDES } from "@/data/site";
import { prepare, sectionsFrom, type Indexed } from "@/lib/search";

/** Every page that is read, in menu order. */
export const PAGES = [
  { href: "/", title: "Home" },
  ...GUIDES.map(({ href, title }) => ({ href, title })),
  { href: "/shubhalekha/make/", title: "Make a Shubhalekha" },
  { href: "/about/", title: "About" },
];

let loading: Promise<Indexed[]> | null = null;

/** One index for the whole visit. Empty when the site could not be read (try again later). */
export function loadIndex(): Promise<Indexed[]> {
  loading ??= (async () => {
    const parser = new DOMParser();
    const each = await Promise.all(PAGES.map(async (p) => {
      try {
        const res = await fetch(asset(p.href));
        return res.ok ? sectionsFrom(parser.parseFromString(await res.text(), "text/html"), p.href, p.title) : [];
      } catch {
        return [];
      }
    }));
    const index = prepare(each.flat());
    if (!index.length) loading = null; // offline before the first visit: try again next time
    return index;
  })();
  return loading;
}
