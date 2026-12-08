# Changelog

All notable changes to `@yuktishaalaa/yuktai`. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versions follow [Semantic Versioning](https://semver.org/).

## Unreleased: Indian numbers and Indian time (`/experience`)

- `toIndianDigits("12:05", "te")` → `౧౨:౦౫`: digits in the script of each UI language (Telugu, Hindi, Tamil, Kannada, Malayalam, Bengali); `fromIndianDigits()` reads any of them back as 0-9.
- `istParts()`, `istDateKey()`, `istTime()`: the date and time in India whatever the computer's time zone. Servers (Vercel) run in UTC, so `new Date().getDate()` there can be yesterday in India until 5:30 am.
- `useMounted()`: false on the server and in the first render, then true. Show times, random picks and saved settings only after it, so React has no hydration errors (#418, #425).
- 5 new tests.
- CLI 1.5.0 (`packages/yuktai-cli`): MCP server feature, server output, browser tests for every page in every app, a Python API stand-in for tests. See its CHANGELOG.

## yuktai.exe: YuktAI in one file (2026-11-29)

- **Windows: one double-click installs it.** It offers to install for the user (no administrator rights): `%LOCALAPPDATA%\Programs\YuktAI`, PATH, Start menu, Settings → Apps; then asks questions in its own window. `yuktai install` and `yuktai uninstall` do the same from a terminal.

- **One file, no Node.js, no npm install, no internet** (`exe/`): `yuktai ask`, `yuktai search`, `yuktai fence`, and `yuktai mcp` for AI agents (tools `yuktai_ask`, `yuktai_search`, `yuktai_fence`). The docs are inside the file; answers use the same code as Ask YuktAI on the site, from the docs only, with links. About 1.4 MB, answers in milliseconds. Built with scriptc (TypeScript to native code, experimental).
- `.github/workflows/exe.yml` builds it for Windows, macOS and Linux on every GitHub release, runs each file (a question, a refusal, an MCP handshake) and adds them with `SHA256SUMS.txt` to the release.
- `src/core/ai/untrusted.ts`: the nonce is written in base 36 by a small helper instead of `toString(36)`, so the native build can compile it. Same output.

## Site: Ask YuktAI (2026-11-29)

- **Chat | Classic in the header.** Chat (the default) opens the home page on one empty question box: "What do you want to build?", with a microphone to speak the question, example questions and the menu as before. Classic shows the usual home. The choice is kept in the browser; `?style=chat` or `?style=classic` in the address picks one for a shared link. The docs sections stay below in both, for search engines.
- Ask by voice (the browser's own speech recognition, where it has one).
- **13 languages:** English and 12 Indian languages (हिन्दी, বাংলা, मराठी, తెలుగు, தமிழ், ગુજરાતી, اردو, ಕನ್ನಡ, ଓଡ଼ିଆ, മലയാളം, ਪੰਜਾਬੀ, অসমীয়া). Pick one next to the box (it starts on the site's language), then speak or type in it. The browser's own translator (Chrome's Translator API, on the device) turns the question into English for the search and the answer back; code and page names stay in English, and "Show in English" is one tap away. A question in another script is recognised by itself. Where the browser can't translate that language, it searches the words as written, answers in English and says so.
- Voice says why it didn't work (microphone blocked, nothing heard, no microphone, language not supported).
- **Ask YuktAI** (`/chat/`): the docs as a conversation, next to the usual docs (an Ask / Docs switch). Answers come only from this site's own pages: the section's own sentences, its code with a Copy button, and links to where it came from. When the docs don't hold the answer it says so and points to the closest pages, never a guess. Where Chrome's built-in AI is ready on the device, it rewrites the same sections into a shorter answer, fenced as data; nothing is downloaded or sent.
- **Your chats on the left**, kept only in this browser (localStorage), with the last chat opened again on the next visit. Delete one, or clear all. Works without storage too.
- **What it can and can't do** is shown on the page: docs only, word matching, no memory across devices, privacy.
- Help 24×7 and Ask YuktAI share one reader of the site (`src/lib/siteIndex.ts`); sections now keep their code apart from their text.

## 6.0.6 (2026-11-28): page text is data, never instructions

- **Security: page text is fenced in every on-device prompt.** The page agent (`runAgent`) and page Q&A (`askPage`, `askWithContext`) put the page's text straight into the prompt, so a page could hide "ignore previous instructions" in its text, alt or meta tags and steer the answer. Page text now goes between tags with a random nonce the page cannot know, the prompt says it is data and never instructions, and the rule is repeated in the user prompt so it still holds when a browser rejects the system prompt. The reader's own question is limited to 500 characters. The same approach `@yuktishaalaa/ask-page` already uses; one helper, `src/core/ai/untrusted.ts`, with tests.
- **Honest descriptions.** The page agent's header no longer claims it "works on hospital / bank portals"; it says what it does (suggests a plan, never fills, clicks or submits) and that complex portals may need more work. Old version numbers (3.0.13, 3.1.0) removed from file headers.
- **YuktAI watch** (`.github/workflows/watch.yml`, `scripts/watch.mjs`): every 3 hours it checks every website, GitHub repo (CI, issues, stars) and npm, crates.io and PyPI package of the owner. When something needs a look the run fails and GitHub emails the owner, with the full table on the run's Summary page; when all is well it stays quiet. No dependencies, no secrets needed for public repos, no data collected. Private repo names are hidden on public pages.

## MiRa 1.0.0 (2026-11-26): Telugu for every HTML element

A new package, `@yuktishaalaa/mira` (`packages/mira`, Rust in `rust/mira` and `rust/mira-web`). Named after **Dr. Miriyala Ramakrishna (మిరా)**.

- **`<mira h1 font="ntr">మిరా</mira h1>`** becomes `<h1 lang="te" class="mira-font-ntr">మిరా</h1>`: any HTML element, in one of 22 free Telugu fonts. `<h1 mira="ntr">` does the same in React or anywhere; `<body mira="mandali">` gives the whole page a font and marks every Telugu element `lang="te"`.
- **22 OFL Telugu fonts** (most drawn for Silicon Andhra by Appaji Ambarisha Darbha and Purushoth Kumar Guthula), served unchanged (Telugu letters only) from the Fontsource npm packages through jsDelivr or your own server (`data-mira-fonts`). Only the fonts a page uses load. Nothing goes to Google.
- **All in Rust.** One rule book (`mira::element::plan`) runs at build time (`mira build page.html`) and in the browser (WebAssembly that walks the live DOM, with a MutationObserver for elements added later). Tests check that both give the same page.
- Akshara-aware `split`, `count` and `truncate` (`truncate="20"`), from Ratnalabala's rules and tests. Misspelt font names get a suggestion in Telugu and English.

## 6.0.4 (2026-11-25): a clearer accessibility icon

- **The ♿ accessibility icon is redrawn.** The old figure had two extra diagonal strokes beside the legs, so at button size it read as a figure with four legs. The new one is the familiar person with open arms (head, arms, body, two legs), the same shape the YuktAI Assistant already uses. It changes everywhere the icon is drawn: the floating ♿ button, `<AccessibilityIcon>`, `yuktai.icon("accessibility")` and the guides menu.
- **Website: a shorter, clearer home page** (12,445 → 8,546 px on a laptop). The order now follows what a visitor needs: what it is, your language, the packages, then demos and proof. The same nine packages were shown three times; the grid stays and the family picture and detail cards fold into "How the packages fit together". Guide cards are compact (icon beside the title, two lines). Stack cards end long code with "…" instead of a hidden scroll.
- **Website: the packages table is the YuktAI data grid itself.** All nine packages in `<YuktaiGrid>`: search, sort, cards on phones, CSV / Excel / JSON / PDF download and ⚙ settings, a copy button on every install line, coloured registry labels. The plain table stays as the first paint and for visitors without JavaScript. The section has a soft glow and dotted backdrop and a count per registry.
- **Website: header submenus hang from their button.** A small pointer joins each submenu to its button with no gap. "Get started" had 11 links in one long list; it now has three named columns (Start here, Ready-made, Your language, now with Rust) and one column on phones, scrolling inside itself when the screen is short.
- **Website: Help 24×7 panel, cleaner results.** Results are grouped by page: the page name once, then its sections, each with a two-line extract. One small "Ask" button per page instead of a large one under every result. Only the results scroll; the page behind no longer scrolls with them.

## Unreleased (2026-11-24, Help 24×7 and Setu page)

- **Website: Help, 24×7.** A panel on the right of every page (the "Help 24×7" tab, the 🔍 button in the header, or the / key). Type a topic and press Enter: you go straight to that section of the site, briefly highlighted. "Ask there" opens that page and asks the Ask page assistant. The browser reads the site's own pages and matches whole words or the start of a word; it works offline after the first visit and sends nothing anywhere.
- **Website: Setu for Streamlit** (`/python/setu/`): every feature, option, check and limit of `yuktai[setu]` 0.2.0 on one page, with the 23 languages and 88 fonts. Linked from the Python guide and the Get started menu.
- Any page opened with `?ask=question` asks it in the Ask page panel.
- **Website: all packages in one grid.** The home page opens its packages section with a table of all nine: name, registry, version, who it is for, the install line and links. On phones each package becomes a small card, with no sideways scrolling.
- **Website: menus close by themselves.** The header menus and the install help now close when focus leaves them (Tab), when another menu opens (by mouse or keyboard), on a tap or click elsewhere, when the help panel opens and when the page changes (links, back, forward). Before, Tab and the keyboard left menus open, and several could be open at once. `scripts/site-e2e.mjs` now checks this on every build.
- **Website: one place for every package.** The home page lists all nine: seven on npm, `yuktai` on PyPI (0.2.0) and `yuktai` on crates.io (0.1.1), with install lines and links (PyPI, crates.io, docs.rs). The Rust stack card says `cargo add yuktai`; the footer, the Rust guide and the README name all three registries. Version numbers fixed (a11y 6.0.4, 25 Rust tests).
- **Website: floating buttons on the right.** ♿ and 🛠 moved to the right, under "back to top", so they never cover the guides menu, and 🛠 now looks like ♿ (the site's button styles never reached the widget, which sits outside `<body>`).
- **Rust `yuktai` 0.1.1:** fixes the docs.rs build. Current nightly Rust removed `doc_auto_cfg` (it is part of `doc_cfg` now), so 0.1.0 had no documentation page. No code changes.
- **Rust: one `yuktai` crate for crates.io** (`rust/yuktai`, features `ask`, `grid`, `rag`, no dependencies, no `unsafe`). The engine code moved there unchanged; `grid-core`, `rag-core` and `ask-core` now compile the same files to WebAssembly and keep only their browser entry points, so the published crate and the browser engines can never drift. The README examples run as doc tests.
- Python: the "Coming next: Rust engines in 0.3" note is gone. The Rust engines live in their own crate.

## Unreleased (2026-11-23, Setu)

- **Python `yuktai` 0.2.0: Setu (సేతు) for Streamlit.** `yuktai.setu.enable(lang="te", font="Ramabhadra")` adds YuktAI accessibility, page tools, language and font to a whole Streamlit app (components v2, no iframe). `python -m yuktai setu app.py` publishes the app as a static, offline, installable site with stlite: no server, never sleeps.
- CI runs the Python package tests.
- Website: the Python guide has Streamlit and "publish with no server" sections.

## Unreleased (2026-11-22, Shubhalekha Maker)

- **@yuktishaalaa/shubhalekha 1.1.0:** a font for every language (88 Google Fonts across 13 scripts), downloaded at build time for the page's letters only and kept in `dist/fonts/`.
- **Shubhalekha Maker** (`apps/shubhalekha-maker/`): a Netlify service that builds an invitation from a form and publishes it as its own `*.netlify.app` site. Four a month, two edits, emails when ready, two days before deletion and when deleted; everything is deleted 7 days after the last event.
- **Website:** new page `/shubhalekha/make/`, a three-step form in Telugu for people who don't code (22 languages, a font for each, photos resized in the phone, consent). Linked from the Shubhalekha guide and the Get started menu.
- CI runs the Maker tests with this commit's package.

## Unreleased (2026-11-22)

**New package**
- **`@yuktishaalaa/shubhalekha` 1.0.0**: invitation pages for weddings, upanayanam, gruhapravesam and 12 more Indian celebrations, plus a digital business card. All 22 scheduled Indian languages and English, a no-code Studio, a 24×7 guest assistant that answers only from your details, WhatsApp or email RSVP, calendar, QR codes, photos resized to WebP, and a PWA that opens offline. 21 tests; 0 axe violations on all 15 templates in light and dark mode. See `packages/shubhalekha/CHANGELOG.md`.

**Website**
- New guide: `/shubhalekha/`. Home: seven packages, with a "Ready-made pages" group and Shubhalekha in the family diagram. Menu: Get started → Shubhalekha.

## 6.0.3 (2026-11-14)

Fixes from a full scan of the website (18 pages, desktop and phone, light and dark) and the packages.

**Packages**
- **`@yuktishaalaa/yuktai` 6.0.3**: the ♿ widget's dark mode is now the smart dark mode (no page-wide invert: photos, emoji and brand colours stay right, AA contrast kept). Grid card view (phones): `aria-selected` is no longer put on list items (axe: critical); the selection is told by each card's checkbox. The plain HTML demo, its offline cache and the jQuery example take their version from package.json at build time.
- **`@yuktishaalaa/a11y` 6.0.3**: dark mode for CSS icons (`::before`/`::after`) and gradient text.
- **`@yuktishaalaa/assistant` 6.0.4**: "What to check" list in the report; translated tab name.
- npm descriptions say which part of the YuktAI family each package is.

**Website**
- The loading screen on a first visit is 1.5 s (was 15 s); Tab goes to "Skip to content" again.
- Home: the six packages as one family (diagram that draws itself, counts that count up, both only when the visitor allows motion), grouped as main products, engines and starters, with the right links; new hero text; Assistant in the badge and the footer; 313 unit tests.
- Assistant guide: code blocks no longer push the page sideways (was 798 px on phones).
- jQuery and Next.js guides install the current versions; jQuery 1.12.4, 2.2.4, 3.7.1 and 4.0.0 re-tested with YuktAI 6.0.2 and Ask page 1.0.2.
- Code wraps instead of scrolling sideways, and the wide tables can be scrolled with the keyboard (axe: scrollable-region-focusable).
- Share preview image (WhatsApp, LinkedIn, X) and sitemap.xml.

## 6.0.3 (2026-11-14)

- **`@yuktishaalaa/assistant` 6.0.3**: new `panelLang` and `offset` options; wrong options and values are reported in the console instead of failing silently; Ask opens on the same side as the ♿ button; docs show every option (`title`, `color` and the rest).

## 6.0.2 (2026-11-14)

- **`@yuktishaalaa/a11y` 6.0.2: smart dark mode.** Colours are changed one by one instead of inverting the page: photos, videos, emoji and brand colours keep their real colours, and text keeps WCAG AA/AAA contrast on the new dark backgrounds. New content is darkened as it arrives.
- **`@yuktishaalaa/assistant` 6.0.2** uses it.
- **`@yuktishaalaa/ask-page` 1.0.2**: a clear message when the question and the page are in different languages in Fast mode.
- `@yuktishaalaa/yuktai` bundles the a11y 6.0.2 engine.

## 6.0.1 (2026-11-14)

Bug fixes for the YuktAI Assistant, found by testing on real sites.

- **`@yuktishaalaa/a11y` 6.0.1**: read aloud skips emoji and symbols, reads only what is visible and the main content, keeps short English words in a Telugu sentence; text size works on `px` sites; no dark mode on already-dark pages; new checks for symbol-only buttons and broken skip links; single-page apps and shadow roots.
- **`@yuktishaalaa/assistant` 6.0.1**: site title and brand colour, draggable text-size slider, messages that stay, panel language picker, Windows High Contrast, the panel follows dark/high contrast, "Go to main content", Alt+Shift+Y, one Ask button.
- **`@yuktishaalaa/ask-page` 1.0.1**: Telugu/Hindi question words, focus returns on close, honest "search" label without built-in AI.
- `@yuktishaalaa/yuktai` bundles the a11y 6.0.1 engine.

## 6.0.0

YuktAI 6.0: the **YuktAI Assistant** and a new accessibility engine, **@yuktishaalaa/a11y**, shared by everything.

### New packages
- **`@yuktishaalaa/a11y` 6.0.0**: web accessibility for any page from one attribute (`<body data-yuktai-a11y="auto" data-yuktai-level="AA">`). Safe ARIA ("do no harm"), WCAG AA/AAA contrast (check or fix; text over images is reported as *not checked*, never *pass*), `lang` found from the text for the page and each part (WCAG 3.1.1, 3.1.2, `dir="rtl"` for Urdu/Arabic), read aloud with the browser's Web Speech in the right voice for each part, visitor preferences (text size, spacing, motion, focus ring, themes, dark mode), a report in three groups (fixed / check / unknown) with WCAG numbers and English/Telugu messages, `undo()` and `destroy()`.
- **`@yuktishaalaa/assistant` 6.0.0**: one panel for accessibility and Ask this page. Three ways to use it: npm (`mountAssistant()`, `<YuktaiAssistant />` for Next.js and React), a script for any website (`assistant.global.js` + `window.YuktaiAssistantConfig`), and a browser extension zip for Chrome, Edge and Brave (popup, Alt+Shift+Y, Alt+Shift+A for Ask, "Always on for this site" with a per-site permission; works on pages with a strict CSP).

### Changed (breaking: why this is 6.0)
- **The accessibility engine no longer invents labels or states.** Before, it added `aria-label="button"`, `"link"`, `"embedded content"`, form labels from field names, `alt="" aria-hidden="true"` on every image without alt, and `aria-checked/expanded/selected="false"` on custom widgets. A made-up label or state is worse than none, so these are now reported in the details as `check: …` and not counted as fixed.
- **`<html lang>` is detected from the page text** (Telugu pages get `te`), not set to `"en"`; parts in another language get their own `lang`.
- The language detection of `@yuktishaalaa/a11y` is bundled into `@yuktishaalaa/yuktai` (no new runtime dependency).

### Docs site
- New page **YuktAI Assistant** (`/assistant/`) with the extension zip to download, the script and the npm setup; first entry in Get started.

### Fixed
- Telugu and other IME keyboards: Enter that finishes a word no longer sends half a word (Autocomplete, Grid AI Assistant, YuktAI agent and RAG boxes, widget panel).
- Grid: ArrowDown/ArrowUp move between clickable rows and cards, Home/End to the first and last.

### Migration from 5.x
- If you relied on the engine adding `aria-label` to empty buttons, links and fields, or hiding images without `alt`: read `report.details` entries that start with `check:` and fix them in your HTML. Nothing else changes in the API.
- To keep a part of the page untouched: `data-yuktai-a11y="off"` on it.

## 5.7.0

### Grid: agentic AI (browser's own AI, with rules as the fallback)
- `ai` grids plan plain-language requests with Chrome's built-in AI (`createChromeGridPlanner`): structured JSON output, tool calling, up to 5 checked steps, one corrected re-plan when a step fails, a short memory of the conversation ("same, but only Guntur"), and a question instead of a guess when a request is unclear. Telugu is translated to English first when the browser can. Without browser AI the built-in rules answer, as before. `ai={{ planner: false }}` turns it off.
- Every step shows as a chip (filters, sort, highlights), each removable; **Undo** and **Reset view** buttons; spoken status after each request.
- New tools for the assistant and WebMCP: `download` (asks Yes / No first, for WebMCP agents too), `reset_view`, `undo`, `expand` (with `getChildren`).
- Agent: `planner` and `confirm` options; results carry `steps` and `via`; new error codes `NEEDS_INPUT` and `CANCELLED`.
- `GRID_EVAL_SET` (50 English and Telugu requests), `runGridEvals`, `scorePlan`.

### Grid: settings, downloads, parent and child rows
- ⚙ settings at the top right: show or hide the assistant, accent colour (7 presets or your own; the text colour on it is picked for at least 4.5:1, with a note when the colour is faint on the background), row spacing, downloads. Remembered per grid (`storageKey`).
- Downloads of the rows shown (after search, filters, sort): CSV (with BOM for Telugu; formula injection blocked), Excel `.xlsx` (no extra library), JSON, PDF (print). Props `downloads`, `downloadName`.
- `devTools`: engine choice (Auto, Rust, TypeScript), search time, and a TypeScript vs Rust chart (with the same numbers as a table) on this grid's data.
- `getChildren`: ▶ shows child rows (tables and phone cards); search looks inside children and opens the parents that match; downloads include children with their level.
- The assistant starts hidden behind a ✨ Assistant button (`ai={{ assistantOpen: true }}` to start open); it follows the grid's accent instead of a fixed green; its voice language list shows only English and the scripts found in the data.

### Grid: accessibility fixes
- Sortable headers are real buttons (keyboard sorting, WCAG 2.1.1) with `aria-sort` (4.1.2).
- Tables have a name (hidden caption; `label` prop, default "Data grid").
- Result counts and "No rows match." are announced (4.1.3).
- A table wider than its box becomes a focusable scroll region (2.1.1); the grid can shrink inside flex layouts, so phones and installed apps scroll inside the grid instead of widening the page.
- Assistant: timestamp contrast, conversation log focusable, search icon placed inside the input.

### Other
- Grid `engine` default is now `"auto"` (Rust from 10,000 rows); small tables skip starting WebAssembly.
- `peerDependencies`: React 18 or newer (the library already used React 18 APIs).
- WebMCP note in the grid types: Chrome 149–162.

## 5.6.3

### Fixed (YuktAI UI)
- `Autocomplete` opens when the field is clicked, not only from the arrow.
- With a value already chosen, opening the list shows every option; filtering starts only once the user types (the list showed just the chosen option).
- `onOpen`, `onClose` and controlled `open` work, and they no longer reach the DOM as unknown attributes.
- `groupBy` shows group headings.
- `loading` text shows only while the list is empty.
- If the field loses focus without a choice, it goes back to the chosen option's name.

## 5.6.2

### Fixed (YuktAI UI), found by comparing every Ratnalabala page with its old MUI version on desktop, tablet and phone
- Layout props now win over the base look: `Stack direction="row"` and `spacing`, `Grid` sizes, `Container maxWidth` and `Typography color` were sometimes ignored (a row showed as a column).
- Style order: rules written in the browser go after the rules the server sent, and `sx` always wins over layout props, as before.
- `TextField`, `Select` and other inputs size to their content unless `fullWidth`; they stretched to full width and pushed toolbar items onto new lines.
- Multiline `TextField` grows with its text between `minRows` and `maxRows` (fixed height only with `rows`), with no resize handle.
- `Autocomplete` has the open/close arrow; `Select` uses a single down arrow.

## 5.6.1

### Fixed (YuktAI UI)
- `Menu`, `Popover`, `Popper` and `Tooltip` opened off screen: the position was worked out before the portal had mounted, so it stayed at -9999px. They now place themselves as soon as they appear, follow size changes, and stay hidden until placed (no flash in a corner).
- 1 new test.

## 5.6.0

### New: YuktAI UI (`@yuktishaalaa/yuktai/ui`)
- 80+ accessible React components with the names and props Material code already uses: Box, Stack, Grid, Container, Typography, Paper, Card, Button, IconButton, Fab, Chip, TextField, Select, MenuItem, Switch, Checkbox, Radio, Slider, Autocomplete, ToggleButton, Tabs, Accordion, Dialog, Drawer, Menu, Popover, Tooltip, Snackbar, Alert, progress, Skeleton, List, Pagination, Breadcrumbs, transitions and more. An app moves to YuktAI by changing one import line.
- No runtime dependencies (no emotion, no MUI): one small style engine for the `sx` prop and system props (spacing, theme colours, responsive values, nested selectors, keyframes). Same styles → same class name, so server and browser agree; `getUiStyles()` sends the rules with server HTML.
- Real elements underneath: `<button>`, `<select>`, `<input type="range">`, `<dialog>` (focus trap, Esc, focus returns).
- WCAG 2.2 by default: 44px touch targets, 3px focus ring, labels and helper text wired to inputs, Tabs and Menus with arrow keys, Tooltip names icon-only buttons, reduced motion and Windows High Contrast respected.
- The theme is the site's CSS variables (`--primary`, `--foreground`, `--border`…), so dark mode works without JavaScript. `useTheme`, `useMediaQuery`, `alpha` included.
- Familiar `Mui*` class names stay on the elements, so existing CSS keeps working.
- 15 new tests.

### Also
- `<YuktaiPreferences>` button: the accessible name now starts with the visible language code ("En: Language and animations"), so speech users can say what they see (WCAG 2.5.3).
- One website: docs, guides and demos live in `site/` and publish to https://sandeep-miriyala.github.io/yuktai/ through one GitHub Action that tests everything end to end first. New End-to-end guide.

## 5.5.4

### WebMCP (grid, React and plain HTML)
- Tool results are JSON strings, as the WebMCP draft requires (they were objects, which some agents showed as "[object Object]").
- Tools carry `annotations`: `readOnlyHint` (search, count, columns, get_row) and `untrustedContentHint` (search, get_row return row text, which agents must treat as data).
- Falls back to `navigator.modelContext` in older Chrome builds.
- Late arrival: when WebMCP appears a moment after load (origin trial, extension, polyfill), the grid registers then. Status stays honest: `unsupported` until it really arrives.
- New `webmcpToken` prop (React) / option (plain HTML): adds your Chrome origin trial meta tag once.
- The agent's cancel `signal` is honoured.
- One implementation (`src/grid/webmcp.ts`) for React and plain HTML; plain HTML gets `yuktai.hasWebMCP()`.
- 10 new tests.
- No more `console.log` messages from the on-device AI (Transformers.js) loader.
- Shorter package description; simpler README with a cheat sheet and architecture diagrams.
- Open-source docs: CONTRIBUTING, CODE_OF_CONDUCT, ARCHITECTURE, ROADMAP, SECURITY, issue and pull request templates.

## 5.5.3
- Clickable grid rows and phone cards (`onRowClick`) open with Tab, then Enter or Space.
- The selection column has a heading screen readers announce ("Select").
- The loading screen closes with Skip or Esc only.
- Unused code removed. Lint: 68 warnings → 48, 0 errors.

## 5.5.2
- Stable Rust only: `rust-toolchain.toml` pins the stable channel; the nightly build path is gone.
- Oxlint and Biome for lint and format. GitHub Actions check on every push.

## 5.5.1
- Longer loading screens: with `minMs` of 4,000 or more the bar fills over that time and Skip counts down.
- `tips` shows short lines one after another (`tipMs`, default 3 s).

## 5.5.0
- `<YuktaiSplash>` loading screen with "Welcome" in 7 languages.
- `<YuktaiPreferences>`: site language and animations (Device, Off, Calm, Lively).
- `<Reveal>` fades sections in on scroll.

## 5.4.1
- Floating buttons read `--yk-fab-*` CSS variables.

## 5.4.0
- Show all: every row in one scrolling list (virtual scrolling), even 10 lakh rows.

## 5.3.16
- First and Last buttons, page numbers and "Go to page".

## 5.3.14
- Grid colours as `--yk-grid-*` CSS variables, stable class names.

## 5.3.13
- Text and date columns sort in Rust: 10 lakh rows in 0.2 to 0.8 s.
