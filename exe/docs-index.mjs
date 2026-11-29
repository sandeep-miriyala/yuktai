
/**
 * Builds exe/docs.generated.ts from the built YuktAI website.
 *
 * The generated documentation is embedded in the executable.
 * No internet connection is needed at runtime.
 *
 * Usage:
 *   node exe/docs-index.mjs
 *   node exe/docs-index.mjs site/out
 *   node exe/docs-index.mjs https://sandeep-miriyala.github.io/yuktai
 *
 * Node 22:
 *   --experimental-strip-types
 *
 * Node 24:
 *   No flag required.
 *
 * Dependency:
 *   npm install --no-save linkedom
 */

import {
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
  existsSync,
} from "node:fs";

import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parseHTML } from "linkedom";

import { sectionsFrom } from "../site/src/lib/search.ts";

/* ---------- configuration ---------- */

const here = fileURLToPath(new URL(".", import.meta.url));

const FROM = process.argv[2] ?? join(here, "../site/out");

const LIVE = /^https?:\/\//.test(FROM);

// Keep generated TypeScript string literals small.
// This avoids one enormous string literal during ScriptC compilation.
const CHUNK_SIZE = 12_000;

const OUTPUT = join(here, "docs.generated.ts");

if (!LIVE && !existsSync(join(FROM, "index.html"))) {
  console.error(
    `[docs-index] ${FROM}/index.html not found. ` +
    "Build the site first (cd site && npm run build)."
  );

  process.exit(1);
}

/* ---------- excluded pages ---------- */

const SKIP = new Set([
  "/404/",
  "/_not-found/",
  "/chat/",
  "/screenshots/",
  "/brand/",
  "/downloads/",
  "/diagrams/",
]);

/* ---------- discover local pages ---------- */

function pages(dir) {
  const found = [];

  for (const name of readdirSync(dir)) {
    const path = join(dir, name);

    if (name.startsWith("_next")) continue;

    const info = statSync(path);

    if (info.isDirectory()) {
      found.push(...pages(path));
    } else if (name === "index.html") {
      found.push(path);
    }
  }

  return found;
}

/* ---------- documentation sources ---------- */

/**
 * Returns:
 * [
 *   [pagePath, asyncHtmlReader],
 *   ...
 * ]
 */
async function sources() {
  if (!LIVE) {
    return pages(FROM).sort().map((file) => {
      const rel = relative(FROM, file)
        .split(sep)
        .slice(0, -1)
        .join("/");

      const href = rel ? `/${rel}/` : "/";

      return [
        href,
        async () => readFileSync(file, "utf8"),
      ];
    });
  }

  // Live site: discover pages through sitemap.xml.
  const base = FROM.replace(/\/+$/, "");

  const response = await fetch(`${base}/sitemap.xml`);

  if (!response.ok) {
    throw new Error(
      `sitemap.xml: HTTP ${response.status}`
    );
  }

  const sitemap = await response.text();

  const basePath = new URL(base).pathname.replace(/\/+$/, "");

  const urls = [
    ...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g),
  ].map((match) => match[1].trim());

  return urls.map((url) => {
    const pathname = new URL(url).pathname;

    const href =
      pathname.slice(basePath.length) || "/";

    return [
      href,
      async () => {
        const result = await fetch(url);

        if (!result.ok) {
          throw new Error(`HTTP ${result.status}`);
        }

        return result.text();
      },
    ];
  });
}

/* ---------- extract documentation ---------- */

const clean = (value) =>
  (value ?? "").replace(/\s+/g, " ").trim();

const sections = [];

for (const [href, read] of await sources()) {
  if (SKIP.has(href)) continue;

  try {
    const html = await read();

    const { document } = parseHTML(html);

    const title =
      clean(document.querySelector("main h1")?.textContent) ||
      clean(document.title).replace(
        /\s*[|·–-]\s*YuktAI.*$/,
        ""
      ) ||
      href;

    // Use the same section extraction as Ask YuktAI.
    sections.push(
      ...sectionsFrom(document, href, title)
    );

  } catch (error) {
    console.error(
      `[docs-index] Could not read ${href}:`,
      error
    );
  }
}

/* ---------- package version ---------- */

const packageJson = JSON.parse(
  readFileSync(
    join(here, "../package.json"),
    "utf8"
  )
);

const version = packageJson.version;

const built = new Date()
  .toISOString()
  .slice(0, 10);

/* ---------- serialize documentation ---------- */

// Serialize once.
const serialized = JSON.stringify(sections);

/**
 * Split a string into manageable chunks.
 *
 * Do not split UTF-16 surrogate pairs.
 */
function splitIntoChunks(value, chunkSize) {
  const chunks = [];

  let start = 0;

  while (start < value.length) {
    let end = Math.min(
      start + chunkSize,
      value.length
    );

    if (end < value.length) {
      const lastCode = value.charCodeAt(end - 1);

      // Prevent splitting a surrogate pair.
      if (
        lastCode >= 0xd800 &&
        lastCode <= 0xdbff
      ) {
        end--;
      }
    }

    chunks.push(value.slice(start, end));

    start = end;
  }

  return chunks.length ? chunks : ["[]"];
}

const chunks = splitIntoChunks(
  serialized,
  CHUNK_SIZE
);

/* ---------- generate TypeScript ---------- */

// Each chunk becomes a small string literal.
// The flat array contains strings, not nested documentation objects.
const chunksCode = chunks
  .map((chunk) => `  ${JSON.stringify(chunk)}`)
  .join(",\n");

const body = `/**
 * Generated by exe/docs-index.mjs.
 * Do not edit manually.
 *
 * YuktAI documentation embedded at build time.
 * No internet connection is required at runtime.
 */

export const DOCS_VERSION = ${JSON.stringify(version)};

export const DOCS_BUILT = ${JSON.stringify(built)};

// Documentation is split into small string chunks.
// This reduces compiler pressure on ScriptC,
// including Windows stack overflow issues (0xC00000FD).

const DOCS_JSON_PARTS = [
${chunksCode}
] as const;

// Reconstruct and parse documentation at runtime.
export const DOCS = JSON.parse(
  DOCS_JSON_PARTS.join("")
) as any[];
`;

/* ---------- write generated file ---------- */

writeFileSync(OUTPUT, body, "utf8");

const pageCount = new Set(
  sections.map((section) => section.page)
).size;

console.log(
  `[docs-index] ${sections.length} sections from ${pageCount} pages`
);

console.log(
  `[docs-index] JSON size: ${Buffer.byteLength(serialized, "utf8")} bytes`
);

console.log(
  `[docs-index] String chunks: ${chunks.length}`
);

console.log(
  `[docs-index] Generated: ${OUTPUT}`
);
