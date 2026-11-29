// Builds exe/docs.generated.ts from the built site (site/out), so yuktai.exe
// can answer from the YuktAI docs with no internet.
//
// The pages are cut into sections exactly as Ask YuktAI does in the browser
// (site/src/lib/search.ts, sectionsFrom), so the exe and the site give the
// same answers.
//
//   node exe/docs-index.mjs [site/out]                         from a local build
//   node exe/docs-index.mjs https://sandeep-miriyala.github.io/yuktai   from the live site
//   (Node 22 needs --experimental-strip-types; Node 24 needs no flag)
//
// Needs linkedom for the HTML parsing: npm install --no-save linkedom

import { readFileSync, readdirSync, statSync, writeFileSync, existsSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parseHTML } from "linkedom";
import { sectionsFrom } from "../site/src/lib/search.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const FROM = process.argv[2] ?? join(here, "../site/out");
const LIVE = /^https?:\/\//.test(FROM);
if (!LIVE && !existsSync(join(FROM, "index.html"))) {
  console.error(`[docs-index] ${FROM}/index.html not found. Build the site first (cd site && npm run build).`);
  process.exit(1);
}

// Pages that are not documentation
const SKIP = new Set(["/404/", "/_not-found/", "/chat/", "/screenshots/", "/brand/", "/downloads/", "/diagrams/"]);

function pages(dir) {
  const found = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (name.startsWith("_next")) continue;
    if (statSync(p).isDirectory()) found.push(...pages(p));
    else if (name === "index.html") found.push(p);
  }
  return found;
}

/** [page path, how to read its HTML] for every page */
async function sources() {
  if (!LIVE) {
    return pages(FROM).sort().map((file) => {
      const rel = relative(FROM, file).split(sep).slice(0, -1).join("/");
      return [rel ? `/${rel}/` : "/", async () => readFileSync(file, "utf8")];
    });
  }
  // the live site: its sitemap lists every page
  const base = FROM.replace(/\/+$/, "");
  const res = await fetch(`${base}/sitemap.xml`);
  if (!res.ok) throw new Error(`sitemap.xml: HTTP ${res.status}`);
  const locs = [...(await res.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  return locs.map((url) => [new URL(url).pathname.slice(new URL(base).pathname.length) || "/", async () => {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.text();
  }]);
}

const clean = (s) => (s ?? "").replace(/\s+/g, " ").trim();
const sections = [];
for (const [href, read] of await sources()) {
  if (SKIP.has(href)) continue;
  try {
    const { document } = parseHTML(await read());
    const title = clean(document.querySelector("main h1")?.textContent) || clean(document.title).replace(/\s*[|·–-]\s*YuktAI.*$/, "") || href;
    sections.push(...sectionsFrom(document, href, title));
  } catch (error) {
    console.error(`[docs-index] could not read ${href}:`, error);
  }
}

const version = JSON.parse(readFileSync(join(here, "../package.json"), "utf8")).version;
const body = `// Made by exe/docs-index.mjs from the built site. Do not edit; run it again.
import type { Section } from "../site/src/lib/search.ts";

export const DOCS_VERSION = ${JSON.stringify(version)};
export const DOCS_BUILT = ${JSON.stringify(new Date().toISOString().slice(0, 10))};
// One string, parsed when the program starts: a large array literal made
// scriptc overflow its stack on Windows (0xC00000FD) while compiling.
export const DOCS: Section[] = JSON.parse(${JSON.stringify(JSON.stringify(sections))}) as Section[];
`;
writeFileSync(join(here, "docs.generated.ts"), body);
console.log(`[docs-index] ${sections.length} sections from ${new Set(sections.map((s) => s.page)).size} pages → exe/docs.generated.ts`);
