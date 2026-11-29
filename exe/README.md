# yuktai.exe: YuktAI in one file

**One file. No Node.js, no npm install, no internet.** Download it, run it.
It answers questions about YuktAI from the YuktAI docs, and gives AI agents
(Claude, VS Code, Cursor and others) three tools over MCP.

| Your computer | Download |
|---|---|
| Windows | [yuktai-windows-x64.exe](https://github.com/sandeep-miriyala/yuktai/releases/latest/download/yuktai-windows-x64.exe) |
| Mac (Apple silicon) | [yuktai-macos-arm64](https://github.com/sandeep-miriyala/yuktai/releases/latest/download/yuktai-macos-arm64) |
| Linux | [yuktai-linux-x64](https://github.com/sandeep-miriyala/yuktai/releases/latest/download/yuktai-linux-x64) |

Check a download with [SHA256SUMS.txt](https://github.com/sandeep-miriyala/yuktai/releases/latest/download/SHA256SUMS.txt). Newer versions
are on the [Releases](https://github.com/sandeep-miriyala/yuktai/releases) page.
Rename yours to `yuktai.exe` (or `yuktai`) if you like; the examples below use that name.

From PowerShell:

```
Invoke-WebRequest https://github.com/sandeep-miriyala/yuktai/releases/latest/download/yuktai-windows-x64.exe -OutFile yuktai.exe
.\yuktai.exe --version
```

## Try it: step by step

Five minutes, no developer tools. Each step says what you should see.

### Windows (tested on Windows 11, 29 November 2026)

**1. Download.** Click [yuktai-windows-x64.exe](https://github.com/sandeep-miriyala/yuktai/releases/latest/download/yuktai-windows-x64.exe).
If the browser says the file isn't commonly downloaded, choose **Keep**.

**2. Double-click it** in your Downloads folder. Windows says "Windows protected your PC"
the first time, because the file is not signed: choose **More info → Run anyway**.
You should see:

<p><img src="screenshots/1-double-click.png" alt="The YuktAI window: version, 'Runs on this computer only. Nothing is sent anywhere.' and the question 'Install YuktAI on this computer (Start menu and PATH, for you only)? [Y/n]'" width="720"></p>

**3. Press Enter** (or type `y`). It installs for you only, with no administrator rights:

- copies itself to `%LOCALAPPDATA%\Programs\YuktAI\yuktai.exe`
- adds that folder to your PATH, so `yuktai` works in any new terminal
- adds **YuktAI** to the Start menu, and to **Settings → Apps**

<p><img src="screenshots/2-installed.png" alt="After pressing y: 'Installed: C:\Users\...\AppData\Local\Programs\YuktAI\yuktai.exe', the Start menu and uninstall notes, and a prompt to ask a question" width="720"></p>

**4. Ask a question** at the `>` prompt, for example `Which Telugu fonts does MiRa have?`
You get the answer from the docs, with links. Ask something outside YuktAI, like
`What is the capital of France?`, and it says it couldn't find that in the docs: it never guesses.
Press Enter on an empty line to close the window.

**5. Check it is installed.** Open **Settings → Apps → Installed apps** and search `yuktai`:

<p><img src="screenshots/3-settings-apps.png" alt="Windows Settings, Apps, Installed apps: searching yuktai finds 1 app, YuktAI, installed 11/29/2026" width="720"></p>

Also: press the Windows key and type **YuktAI** (it opens straight to the questions), and in a
**new** terminal run `yuktai --version`.

**6. Remove it** (optional): **Settings → Apps → YuktAI → ⋯ → Uninstall**, or `yuktai uninstall`.
The Start menu entry, PATH entry and folder go away.

Prefer not to install? Answer `n` at step 3 and use the file as it is.

### Mac (Apple silicon: M1 and newer)

Not yet tried on a real Mac by us; the file is built and run on a macOS runner on every release.
Please [tell us](https://github.com/sandeep-miriyala/yuktai/issues) how it goes.

1. Download [yuktai-macos-arm64](https://github.com/sandeep-miriyala/yuktai/releases/latest/download/yuktai-macos-arm64).
2. Open **Terminal** and run:
   ```
   cd ~/Downloads
   chmod +x yuktai-macos-arm64
   ./yuktai-macos-arm64 --version
   ```
3. macOS may say it "cannot be opened because the developer cannot be verified" (the file is not signed).
   Open **System Settings → Privacy & Security**, scroll down, choose **Open Anyway** for
   `yuktai-macos-arm64`, then run the command again and choose **Open**.
4. Ask a question:
   ```
   ./yuktai-macos-arm64 ask "Which Telugu fonts does MiRa have?"
   ```
5. To use it from anywhere (optional):
   ```
   mkdir -p ~/.local/bin && mv yuktai-macos-arm64 ~/.local/bin/yuktai
   echo 'export PATH="$HOME/.local/bin:$PATH"' >> ~/.zshrc
   ```
   Open a new Terminal window and run `yuktai --version`. To remove it: `rm ~/.local/bin/yuktai`.

Intel Macs: not built yet.

### Linux (x64)

```
cd ~/Downloads
chmod +x yuktai-linux-x64
./yuktai-linux-x64 --version
./yuktai-linux-x64 ask "Which Telugu fonts does MiRa have?"
```

From anywhere (optional): `mkdir -p ~/.local/bin && mv yuktai-linux-x64 ~/.local/bin/yuktai`.

### What "working" looks like (all systems)

| You run | You should see |
|---|---|
| `--version` | `YuktAI 6.x · docs of <date> · GPL-3.0-only · Yuktishaalaa (Sandeep Miriyala)` |
| `ask "How do I add YuktAI to a Next.js app?"` | An answer, a code block, and links to the docs pages |
| `ask "What is the capital of France?"` | "I couldn't find that in the YuktAI docs, so I won't guess." |
| `search "telugu fonts"` | A list of docs sections with links |

Something different? [Open an issue](https://github.com/sandeep-miriyala/yuktai/issues) with a screenshot.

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
