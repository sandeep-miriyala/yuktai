<p align="center">
  <a href="https://sandeep-miriyala.github.io/yuktai/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/sandeep-miriyala/yuktai/main/brand/yuktai-logo-dark.png">
      <img src="https://raw.githubusercontent.com/sandeep-miriyala/yuktai/main/brand/yuktai-logo-light.png" alt="YuktAI" width="420">
    </picture>
  </a>
</p>

<p align="center">
  <strong>Web apps everyone can use, in Indian languages.</strong><br>
  Free, open-source toolkit for Next.js, React and plain HTML: WCAG 2.2 accessibility, a Rust-fast data grid for 10 lakh rows,<br>
  and AI that answers from your own data, all in the browser, nothing sent anywhere. One command: <code>npm create yuktai@latest</code>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@yuktishaalaa/yuktai"><img src="https://img.shields.io/npm/v/@yuktishaalaa/yuktai" alt="npm version"></a>
  <a href="https://www.npmjs.com/package/@yuktishaalaa/yuktai"><img src="https://img.shields.io/npm/dm/@yuktishaalaa/yuktai" alt="npm downloads"></a>
  <a href="https://pypi.org/project/yuktai/"><img src="https://img.shields.io/pypi/v/yuktai?label=PyPI" alt="PyPI version"></a>
  <a href="https://crates.io/crates/yuktai"><img src="https://img.shields.io/crates/v/yuktai?label=crates.io" alt="crates.io version"></a>
  <a href="https://github.com/sandeep-miriyala/yuktai/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-GPL--3.0-blue" alt="License: GPL-3.0"></a>
  <a href="https://github.com/sandeep-miriyala/yuktai/actions/workflows/ci.yml"><img src="https://github.com/sandeep-miriyala/yuktai/actions/workflows/ci.yml/badge.svg" alt="CI status"></a>
  <a href="https://sandeep-miriyala.github.io/yuktai/"><img src="https://img.shields.io/badge/docs-live%20demos-0038b4" alt="Docs"></a>
</p>

<p align="center">
  <a href="https://sandeep-miriyala.github.io/yuktai/">Documentation</a> ·
  <a href="https://sandeep-miriyala.github.io/yuktai/create/">Create an app</a> ·
  <a href="https://sandeep-miriyala.github.io/yuktai/grid/">Demos</a> ·
  <a href="CHANGELOG.md">Changelog</a>
</p>

---

## Quick start

```bash
npm install @yuktishaalaa/yuktai
```

```tsx
"use client"
import { YuktaiGrid } from "@yuktishaalaa/yuktai"

const columns = [
  { key: "name", label: "Name", sortable: true },
  { key: "city", label: "City" },
  { key: "amount", label: "Amount", type: "number", sortable: true },
]

export default function Orders({ rows }) {
  return <YuktaiGrid data={rows} columns={columns} rowKey="id" search pagination={{ pageSize: 25 }} />
}
```

That's it. Search, sort, pages, keyboard navigation and phone cards work out of the box.

**No build step?** Use one script tag:

```html
<script src="https://cdn.jsdelivr.net/npm/@yuktishaalaa/yuktai@5.5.4/vanilla/index.min.js"></script>
<script>yuktai.renderGrid("#orders", { data: rows, columns })</script>
```

**Starting a new app?** One command gives you a ready Next.js app:

```bash
npm create yuktai@latest my-app
cd my-app
npm run dev
```

Only Node.js 18+ is needed. Rust and Python are optional extras.

## Why YuktAI?

- **Fast** – search and sort run in Rust (WebAssembly). 10 lakh rows sort in under a second.
- **Accessible** – WCAG 2.2 checks, keyboard support and screen-reader labels built in.
- **Indian languages** – Indian number format (10,00,000), correct sorting for Telugu and other scripts, voice input in 22 Indian languages.
- **Works anywhere** – Next.js, React, plain HTML and jQuery.
- **Free** – GPL-3.0, free forever.

## How it works

<p align="center"><img src="https://raw.githubusercontent.com/sandeep-miriyala/yuktai/main/docs/diagrams/1-solution-overview.svg" alt="Four ways in: npm create, npm install, a CDN script or pip install. They lead to the yuktai CLI, the library and the PyPI package. The library uses three Rust engines." width="680"></p>

More diagrams (library modules, `npm run dev`, a new app) in [ARCHITECTURE.md](ARCHITECTURE.md).

## What's inside

| | |
|---|---|
| 📊 **Data grid** | Search, sort, filter, pages or one scrolling list, selection, CSV export, themes |
| ♿ **Accessibility** | Contrast, text size, dyslexia font, colour-blind filters, WCAG audit |
| 💬 **Ask this page** | Answers questions from your page content |
| 🎨 **163 icons** | Any size and colour, safe in Server Components |
| 🧩 **YuktAI UI** | 80+ accessible components (buttons, forms, dialogs, tabs, menus…) with the names Material code already uses: change one import line, drop MUI and emotion |

Optional, when you need them: a grid assistant that understands plain words, a loading screen, and a Python API with agents in apps made by `npx yuktai`. See the [docs](https://sandeep-miriyala.github.io/yuktai/).

### YuktAI UI

```tsx
import { Box, Button, Dialog, Stack, Tabs, Tab, TextField } from "@yuktishaalaa/yuktai/ui"

<Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ p: 2, bgcolor: "background.paper" }}>
  <TextField label="Name" helperText="As on your ID" />
  <Button variant="contained">Save</Button>
</Stack>
```

- Same component names and props as Material, so moving an app is a find-and-replace of the import. Ratnalabala moved 91 files this way.
- No runtime dependencies: one small engine for `sx` and system props (spacing, theme colours, responsive values, nested selectors, keyframes).
- Real elements: `<button>`, `<select>`, `<input type="range">`, `<dialog>` (focus trap, Esc, focus goes back).
- WCAG 2.2 by default: 44px targets, 3px focus ring, labels wired to inputs, arrow keys in Tabs and Menus, reduced motion.
- Your CSS variables (`--primary`, `--foreground`, `--border`…) are the theme, so dark mode needs no JavaScript.
- Next.js: send the styles with the server HTML using `getUiStyles()` inside `useServerInsertedHTML` (see the docs).

### Grid that understands plain words (5.7.0)

```tsx
<YuktaiGrid
  data={orders}
  columns={columns}
  rowKey="id"
  label="Orders"                 // the table's name for screen readers
  ai                              // ✨ Assistant button; Chrome's built-in AI plans requests
  getChildren={(o) => o.items}    // ▶ parent and child rows
  devTools                        // ⚙ Developer: Auto / Rust / TypeScript, TS vs Rust chart
/>
```

- **Ask in English or Telugu:** "Hyderabad orders above 1 lakh, biggest first" becomes three checked steps (filter, filter, sort), shown as chips you can remove one by one, with **Undo** and **Reset view**.
- **Safe by design:** the model must answer in a JSON schema; every step is checked against the real tools and columns; at most 5 steps; row text is passed as data, never instructions; downloads ask **Yes / No** first (WebMCP agents too). Unclear requests get a question, not a guess. No browser AI? The built-in rules answer.
- **⚙ settings, top right:** show or hide the assistant, your own colour (text colour picked for 4.5:1), row spacing, and **CSV, Excel, JSON, PDF** downloads of what the grid shows.
- **Accessible:** sort buttons work from the keyboard and announce `aria-sort`; result counts and "no rows match" are announced.
- **Evals:** `runGridEvals(planner, tools)` scores any planner on 50 English and Telugu requests (`GRID_EVAL_SET`).

### Ready for AI browsers (WebMCP)

Add `webmcp` and browser AI agents (Gemini in Chrome and others that speak [WebMCP](https://github.com/webmachinelearning/webmcp)) can search, count, filter and sort your grid through the same tools as the built-in assistant:

```tsx
<YuktaiGrid data={rows} columns={columns} rowKey="id" webmcp webmcpToken={process.env.NEXT_PUBLIC_WEBMCP_TOKEN} />
```

- Uses `document.modelContext.registerTool` (falls back to `navigator.modelContext` in older Chrome). Tools return JSON strings and are marked `readOnlyHint` / `untrustedContentHint`.
- Chrome 149–162 need an [origin trial](https://developer.chrome.com/origintrials) token for your site; pass it as `webmcpToken`. Without one, WebMCP works only where the browser already enables it.
- `onWebMCPStatusChange` reports the real state: `unsupported`, `registering`, `ready`, `partial` or `error`.
- Agents only get what the grid already shows. Nothing the visitor types is read or sent.


### Indian numbers and Indian time

```tsx
import { toIndianDigits, istTime, istDateKey, useMounted } from "@yuktishaalaa/yuktai/experience"

toIndianDigits("12:05", "te")   // "౧౨:౦౫"  (te, hi, ta, kn, ml, bn)
istTime()                        // "3:35 PM" in India, even on a UTC server
istDateKey()                     // "2026-12-08"
const mounted = useMounted()     // render the clock only when true: no hydration errors
```

### MCP server for AI apps (CLI 1.5.0)

`npx yuktai init my-app --features mcp --host vercel` adds `/api/mcp` (Vercel's `mcp-handler`): Claude, ChatGPT, Cursor and VS Code can call your app's tools. Every new app also gets browser tests for every page, and apps with the Python API get a stand-in API (vercel-labs/emulate) so those tests run without Python.

## Cheat sheet

### Create an app

| Command | |
|---|---|
| `npm create yuktai@latest my-app` | Create an app (asks a few questions) |
| `npm create yuktai@latest my-app -- --yes` | Create with the defaults |
| `npx yuktai@latest init my-app` | The same, with the `yuktai` command |
| `npx yuktai@latest init my-app --yes` | The same, with the defaults |

### `init` options

| Option | Values | Default |
|---|---|---|
| `--stack` | `next-rust` · `next` | `next-rust` |
| `--template` | `docs` · `starter` | `docs` |
| `--features` | `grid,page-tools,icons,backend` · `none` | all |
| `--host` | `none` · `netlify` · `github-pages` | `none` |
| `--accent` | `blue` · `violet` · `teal` · `orange` | `blue` |
| `--title "My App"` | Site title | |
| `--no-install` | Skip `npm install` | |
| `--no-git` | Skip `git init` | |
| `--yes`, `-y` | Defaults for anything not given | |

```bash
# smallest app: Next.js only, no Rust, no Python
npx yuktai@latest init simple --stack next --features none --yes
```

### Inside your app

| Command | |
|---|---|
| `npm run dev` | Site, Rust build and Python API together (http://localhost:3000) |
| `npx yuktai dev --no-api` | The same without the Python API |
| `npm run build` | Static files in `out/` |
| `npm run lint` | ESLint |
| `npm test` | Site tests |
| `npm run dev:api` | Python API only (http://localhost:8000/docs) |
| `npm run test:api` | API tests (pytest) |
| `npm run test:e2e` | Browser tests (Playwright). First time: `npx playwright install chromium` |
| `npm run agent:test` | Testing Agent: runs every check and explains what failed |
| `npm run assistant` | YuktAI Assistant: `add page contact`, `add api products` |

The last five come with the `backend` feature.

### Library imports

| Import | |
|---|---|
| `@yuktishaalaa/yuktai` | Grid, accessibility, page tools |
| `@yuktishaalaa/yuktai/icons` | 163 icons |
| `@yuktishaalaa/yuktai/experience` | Loading screen, language and animation picker |
| `@yuktishaalaa/yuktai/ui` | YuktAI UI: 80+ accessible components, `sx`, `useTheme`, `useMediaQuery` |
| `@yuktishaalaa/yuktai/head` | Small scripts for `<head>` |

## Live demos

| Site | |
|---|---|
| [miriyalas.github.io/yuktai](https://miriyalas.github.io/yuktai/) | Made with no laptop: created, built and published from a browser with GitHub Codespaces |
| [పద్యాలవాల](https://sandeep-miriyala.github.io/padyalavala/) | Telugu poetry site: Rust search, Grid AI Assistant in Telugu, listen and share |
| [YuktAI site](https://sandeep-miriyala.github.io/yuktai/) | Docs, guides, playgrounds and live demos, in one place |
| [Plain HTML demo](https://sandeep-miriyala.github.io/yuktai/vanilla/) | No framework, one script |

**No laptop?** Open [GitHub Codespaces](https://github.com/codespaces) → Blank, run `npm create yuktai@latest my-app -- --yes`, push, then Settings → Pages → Source: GitHub Actions. [Step by step](https://sandeep-miriyala.github.io/yuktai/create/#codespaces)

## Documentation

Everything else (grid options, styling, accessibility tools, jQuery, the CLI, agents) lives in the docs:

**https://sandeep-miriyala.github.io/yuktai/**

## Packages

Ten free packages, one family: eight on npm, one on PyPI, one on crates.io.

| Package | Install | |
|---|---|---|
| [`@yuktishaalaa/yuktai`](https://www.npmjs.com/package/@yuktishaalaa/yuktai) | `npm i @yuktishaalaa/yuktai` | This library: data grid, accessibility copilot, page tools, icons |
| [`@yuktishaalaa/assistant`](https://www.npmjs.com/package/@yuktishaalaa/assistant) | `npm i @yuktishaalaa/assistant` | Accessibility and Ask this page for any website ([guide](https://sandeep-miriyala.github.io/yuktai/assistant/)) |
| [`@yuktishaalaa/a11y`](https://www.npmjs.com/package/@yuktishaalaa/a11y) | `npm i @yuktishaalaa/a11y` | The accessibility engine |
| [`@yuktishaalaa/ask-page`](https://www.npmjs.com/package/@yuktishaalaa/ask-page) | `npm i @yuktishaalaa/ask-page` | "Ask this page" side panel |
| [`create-yuktai`](https://www.npmjs.com/package/create-yuktai) | `npm create yuktai@latest` | Create a new app in one command |
| [`yuktai`](https://www.npmjs.com/package/yuktai) (npm) | `npx yuktai init` | The command line inside every YuktAI app |
| [`yuktai`](https://pypi.org/project/yuktai/) (PyPI) | `pip install "yuktai[setu]"` | Django, Flask, FastAPI and Streamlit (Setu: offline, no server) ([guide](https://sandeep-miriyala.github.io/yuktai/python/setu/)) |
| [`yuktai`](https://crates.io/crates/yuktai) (crates.io) | `cargo add yuktai` | The Rust engines: Telugu-aware search and the 10 lakh row grid ([docs.rs](https://docs.rs/yuktai)) |
| [`@yuktishaalaa/shubhalekha`](https://www.npmjs.com/package/@yuktishaalaa/shubhalekha) | శుభలేఖ: invitation pages for 15 Indian celebrations in 22 Indian languages ([guide](https://sandeep-miriyala.github.io/yuktai/shubhalekha/)) |
| [`@yuktishaalaa/mira`](https://www.npmjs.com/package/@yuktishaalaa/mira) | `<script src="https://cdn.jsdelivr.net/npm/@yuktishaalaa/mira" defer></script>` | MiRa (మిరా): `<mira h1 font="ntr">మిరా</mira h1>`, any HTML element in 22 free Telugu fonts ([guide](https://sandeep-miriyala.github.io/yuktai/mira/)) |

## Download: yuktai.exe (no Node.js)

**One file. No Node.js, no npm install, no internet.** It answers YuktAI questions from the docs, with links, and gives AI agents (Claude, VS Code, Cursor) three tools over MCP. [How to use it](exe/README.md).

| Your computer | Download |
|---|---|
| Windows | [yuktai-windows-x64.exe](https://github.com/sandeep-miriyala/yuktai/releases/latest/download/yuktai-windows-x64.exe) |
| Mac (Apple silicon) | [yuktai-macos-arm64](https://github.com/sandeep-miriyala/yuktai/releases/latest/download/yuktai-macos-arm64) |
| Linux | [yuktai-linux-x64](https://github.com/sandeep-miriyala/yuktai/releases/latest/download/yuktai-linux-x64) |

Check a download with [SHA256SUMS.txt](https://github.com/sandeep-miriyala/yuktai/releases/latest/download/SHA256SUMS.txt). All versions: [Releases](https://github.com/sandeep-miriyala/yuktai/releases).

```
yuktai-windows-x64.exe ask "How do I add YuktAI to a Next.js app?"
```

**Windows: double-click it to install** (Start menu, PATH, Settings → Apps; no administrator rights). It says "Windows protected your PC" the first time, because the file is not signed: choose **More info → Run anyway**. Step-by-step test for Windows, Mac and Linux, with screenshots: [Try it](exe/README.md#try-it-step-by-step).

<p><img src="exe/screenshots/2-installed.png" alt="yuktai.exe on Windows after a double-click: installed for this user, ready for questions" width="640"></p>

## Compatibility

Next.js 13–16 · React 18–19 · Node 18+ · All modern browsers · jQuery 1.12–4.0

## Contributing

Issues and pull requests are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md) and the map in [ARCHITECTURE.md](ARCHITECTURE.md). Please follow the [Code of Conduct](CODE_OF_CONDUCT.md), and read [SECURITY.md](SECURITY.md) before reporting a security problem. What's coming: [ROADMAP.md](ROADMAP.md).

## License

[GPL-3.0](LICENSE) © Sandeep Miriyala, Yuktishaalaa AI Lab
