// The app keeps one settings file: yuktai.config.ts. Next.js still needs a next.config file
// in the app folder, so `yuktai dev` and `yuktai build` write one just for that run and
// remove it afterwards. An app that has its own next.config.* keeps it untouched.
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const NEXT_CONFIG_FILE = "next.config.mjs";
const MARK = "// made by yuktai for this run; your settings live in yuktai.config.ts";
const NAMES = ["next.config.js", "next.config.mjs", "next.config.cjs", "next.config.ts", "next.config.mts"];

// output: "server" in yuktai.config.ts: Next.js runs as a server (API routes, /api/mcp), no out/
export const NEXT_CONFIG_SERVER = `${MARK}
// Server output: next build + next start (Vercel runs it as-is). API routes such as the
// MCP server in src/app/api/mcp work here. Set output: "static" in yuktai.config.ts for out/.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

export default {
  trailingSlash: true,
  images: { unoptimized: true },
  basePath,
};
`;

/** "server" when yuktai.config.ts says output: "server", else "static". */
export function outputMode(cwd = process.cwd()) {
  for (const n of ["yuktai.config.ts", "yuktai.config.mjs", "yuktai.config.js"]) {
    const f = join(cwd, n);
    if (existsSync(f)) return /^\s*output:\s*["']server["']/m.test(readFileSync(f, "utf8")) ? "server" : "static";
  }
  return "static";
}

export const NEXT_CONFIG = `${MARK}
// Static export: plain files in out/, any free host works. NEXT_PUBLIC_BASE_PATH is set
// for GitHub Pages, where the site lives under /<repo>/.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

export default {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  basePath,
};
`;

const ours = (file) => existsSync(file) && readFileSync(file, "utf8").startsWith(MARK);

/** Writes next.config.mjs when the app has none. Returns a function that removes it again. */
export function ensureNextConfig(cwd = process.cwd()) {
  const file = join(cwd, NEXT_CONFIG_FILE);
  const theirs = NAMES.some((n) => existsSync(join(cwd, n)) && !ours(join(cwd, n)));
  if (theirs) return () => {};
  writeFileSync(file, outputMode(cwd) === "server" ? NEXT_CONFIG_SERVER : NEXT_CONFIG);
  let done = false;
  return () => {
    if (done) return;
    done = true;
    try {
      if (ours(file)) rmSync(file);
    } catch {
      /* already gone */
    }
  };
}
