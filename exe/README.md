# yuktai.exe: YuktAI in one file

**One file. No Node.js, no npm install, no internet.** Download it, run it.
It answers questions about YuktAI from the YuktAI docs, and gives AI agents
(Claude, VS Code, Cursor and others) three tools over MCP.

| Your computer | Download |
|---|---|
| Windows | [yuktai-windows-x64.exe](https://github.com/sandeep-miriyala/yuktai/releases/download/exe-v1.0.0/yuktai-windows-x64.exe) |
| Mac (Apple silicon) | [yuktai-macos-arm64](https://github.com/sandeep-miriyala/yuktai/releases/download/exe-v1.0.0/yuktai-macos-arm64) |
| Linux | [yuktai-linux-x64](https://github.com/sandeep-miriyala/yuktai/releases/download/exe-v1.0.0/yuktai-linux-x64) |

Check a download with [SHA256SUMS.txt](https://github.com/sandeep-miriyala/yuktai/releases/download/exe-v1.0.0/SHA256SUMS.txt). Newer versions
are on the [Releases](https://github.com/sandeep-miriyala/yuktai/releases) page.
Rename yours to `yuktai.exe` (or `yuktai`) if you like; the examples below use that name.

From PowerShell:

```
Invoke-WebRequest https://github.com/sandeep-miriyala/yuktai/releases/download/exe-v1.0.0/yuktai-windows-x64.exe -OutFile yuktai.exe
.\yuktai.exe --version
```

## Install on Windows: one double-click

Double-click `yuktai-windows-x64.exe`. It asks **"Install YuktAI on this computer?"**;
press Enter and it:

- copies itself to `%LOCALAPPDATA%\Programs\YuktAI\yuktai.exe` (for you only, no administrator rights)
- adds that folder to your PATH, so `yuktai` works in any new terminal
- adds **YuktAI** to the Start menu, and to **Settings → Apps** so you can remove it there

Then the same window lets you ask questions. Later, open **YuktAI** from the
Start menu to ask more. To remove it: **Settings → Apps → YuktAI → Uninstall**,
or `yuktai uninstall`. Prefer not to install? Answer `n` and use the file as it is.

## Use it yourself

```
yuktai ask "How do I add YuktAI to a Next.js app?"
yuktai search "telugu fonts"
yuktai fence "<text you copied from a web page>"
yuktai --version
```

- **ask** answers from the docs: their own sentences, the code, and links to
  the pages. When the docs don't cover a question it says so and points to
  the closest pages. **It never guesses.**
- **search** lists the docs sections that have your words.
- **fence** wraps untrusted text (a web page, an email) between tags with a
  random nonce, with the rule to put in your prompt, so instructions hidden
  in the text are read as data and never obeyed. The same fence YuktAI uses
  in the browser (`src/core/ai/untrusted.ts`).

## Give it to an AI agent (MCP)

Add one MCP server in your agent's settings:

```json
"yuktai": { "command": "C:\\tools\\yuktai.exe", "args": ["mcp"] }
```

On a Mac or Linux, give the file's path instead (`/Users/you/tools/yuktai-macos-arm64`).
The agent then has `yuktai_ask`, `yuktai_search` and `yuktai_fence`.

## Privacy

**It runs on your computer only.** There is no network code in it: the docs
are inside the file, read once when it is built. No accounts, no analytics.

## Things to know

- **Windows warns the first time** ("Windows protected your PC", unknown
  publisher), because the file is not signed: signing costs money and YuktAI
  is free. Choose **More info → Run anyway**. macOS may say the same; right-click
  the file → **Open**.
- The docs are those of the day it was built (`yuktai --version` shows the
  date). A new release brings new docs.
- Answers come from matching words, like Ask YuktAI on the site; they are in
  English.
- It is built with [scriptc](https://scriptc.dev/) (TypeScript to native code),
  which is still experimental: about 1.4 MB. On Windows scriptc 0.4.17 stops
  with a stack overflow on this program, so the Windows file is built with
  [Bun](https://bun.sh/) instead (`bun build --compile`): the same code and
  answers, about 110 MB. The workflow switches back by itself once scriptc
  builds it.

## How it is built

`.github/workflows/exe.yml`, on every GitHub release (or by hand from the
Actions tab):

1. `exe/docs-index.mjs` reads the live docs site into `exe/docs.generated.ts`,
   cutting pages into sections the same way Ask YuktAI does in the browser.
2. `scriptc coverage` checks every line compiles to native code, then
   `scriptc build exe/yuktai.ts` makes the file on Windows, macOS and Linux.
3. Each file is run: `--version`, a question, a refusal, and an MCP handshake.
4. The files and `SHA256SUMS.txt` are added to the release.

To build one yourself (Node 24 or newer, and a C linker):

```
npm install --no-save linkedom
node exe/docs-index.mjs https://sandeep-miriyala.github.io/yuktai
npx scriptc@0.4.17 build exe/yuktai.ts -o yuktai --strip
```

GPL-3.0-only · Yuktishaalaa AI Lab · Sandeep Miriyala
