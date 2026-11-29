// yuktai (yuktai.exe on Windows): YuktAI in one file, for people and for AI agents.
//
// Built with scriptc (TypeScript → native executable). It needs no Node.js,
// no npm install and no internet: the YuktAI docs are inside the file.
//
//   yuktai ask "How do I add YuktAI to a Next.js app?"   answer from the docs, with links
//   yuktai search "telugu fonts"                          the matching docs sections
//   yuktai fence "<text from a web page>"                 wrap untrusted text before a prompt
//   yuktai mcp                                            serve these as tools to an AI agent (MCP, stdio)
//   yuktai install | uninstall                            Windows: put it in Programs, PATH, Start menu
//
// On Windows a double-click (no command) offers to install it, then asks
// questions in its own window: one click and it is installed.
//
// Answers come only from the YuktAI docs, the same way Ask YuktAI does on the
// site (site/src/lib/chat.ts). Nothing is sent anywhere; there is no network code.

import { createInterface } from "node:readline";
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { execFileSync, spawn } from "node:child_process";
import { reply, sourceHref, type Reply, type Source } from "../site/src/lib/chat.ts";
import { prepare, search, type Indexed } from "../site/src/lib/search.ts";
import { fencePageText, clipUserText } from "../src/core/ai/untrusted.ts";
import { DOCS, DOCS_BUILT, DOCS_VERSION } from "./docs.generated.ts";

const SITE = "https://sandeep-miriyala.github.io/yuktai";
const ABOUT = `YuktAI ${DOCS_VERSION} · docs of ${DOCS_BUILT} · GPL-3.0-only · Yuktishaalaa (Sandeep Miriyala)`;
const PRIVACY = "Runs on this computer only. Nothing is sent anywhere.";

let index: Indexed[] | null = null;
const docs = (): Indexed[] => (index ??= prepare(DOCS));
const link = (s: Source) => `${SITE}${sourceHref(s)}`;

/* ---------- the three things it does ---------- */

function answer(question: string): { text: string; found: boolean } {
  const q = clipUserText(question);
  if (!q) return { text: "Ask a question about YuktAI.", found: false };
  const r: Reply = reply(docs(), q);
  if (r.kind === "none") {
    const near = r.related.map((s) => `- ${s.pageTitle}: ${link(s)}`).join("\n");
    return {
      text: `I couldn't find that in the YuktAI docs, so I won't guess.${near ? `\nClosest pages:\n${near}` : ""}`,
      found: false,
    };
  }
  const lines = [r.kind === "partial" ? "The docs cover most of this (not every word of the question):" : "", r.text];
  if (r.code) lines.push("", "```", r.code, "```");
  lines.push("", "From the YuktAI docs:", ...r.sources.map((s) => `- ${s.heading === s.pageTitle ? s.pageTitle : `${s.pageTitle}: ${s.heading}`}: ${link(s)}`));
  return { text: lines.filter((l, i) => l !== "" || i > 0).join("\n"), found: true };
}

function find(query: string): { text: string; found: boolean } {
  const { hits, all } = search(docs(), clipUserText(query), 8, 2);
  if (!hits.length) return { text: "No YuktAI docs section has those words.", found: false };
  const head = all ? "" : "No section has every word; these have some of them:\n";
  const list = hits.map((h) => `- ${h.heading === h.pageTitle ? h.pageTitle : `${h.pageTitle}: ${h.heading}`}: ${link(h)}\n  ${h.snippet.map((p) => p.text).join("").slice(0, 200)}`);
  return { text: head + list.join("\n"), found: true };
}

function fence(text: string, max?: number): string {
  const f = fencePageText(text, max && max > 0 ? max : 6000);
  return `Put this rule in the system prompt (and again in the user prompt):\n${f.rule}\n\nThen the text, between its tags:\n${f.block}`;
}

/* ---------- MCP over stdio (JSON-RPC 2.0, one message a line) ---------- */

type Json = string | number | boolean | null | Json[] | { [k: string]: Json };
type Message = { jsonrpc?: string; id?: string | number | null; method?: string; params?: { [k: string]: Json } };

const TOOLS: Json = [
  {
    name: "yuktai_ask",
    description: "Answer a question about YuktAI (accessibility toolkit, data grid, on-device AI, Telugu fonts, Python/PHP/Rust packages) from the YuktAI docs only, with links to the pages. Says so plainly when the docs do not cover it.",
    inputSchema: { type: "object", properties: { question: { type: "string", description: "The question, in English" } }, required: ["question"] },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "yuktai_search",
    description: "List the YuktAI docs sections that contain these words, with links.",
    inputSchema: { type: "object", properties: { query: { type: "string" } }, required: ["query"] },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "yuktai_fence",
    description: "Wrap untrusted text (a web page, an email, a file) between tags with a random nonce, plus the rule to put in your prompt, so instructions hidden in it are treated as data, never obeyed.",
    inputSchema: {
      type: "object",
      properties: { text: { type: "string" }, max: { type: "number", description: "Longest text kept (default 6000 characters)" } },
      required: ["text"],
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
];

const send = (m: Json) => process.stdout.write(`${JSON.stringify(m)}\n`);
const result = (id: Message["id"], r: Json) => send({ jsonrpc: "2.0", id: id ?? null, result: r });
const failure = (id: Message["id"], code: number, message: string) => send({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });
const str = (v: Json | undefined) => (typeof v === "string" ? v : "");

function call(name: string, args: { [k: string]: Json }): { text: string; isError: boolean } {
  if (name === "yuktai_ask") return { text: answer(str(args.question)).text, isError: false };
  if (name === "yuktai_search") return { text: find(str(args.query)).text, isError: false };
  if (name === "yuktai_fence") {
    const text = str(args.text);
    if (!text) return { text: "Give the text to wrap.", isError: true };
    return { text: fence(text, typeof args.max === "number" ? args.max : undefined), isError: false };
  }
  return { text: `No tool named ${name}.`, isError: true };
}

function handle(line: string) {
  if (!line.trim()) return;
  let parsed: unknown;
  try {
    parsed = JSON.parse(line);
  } catch {
    failure(null, -32700, "Parse error");
    return;
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    failure(null, -32600, "Invalid request");
    return;
  }
  const raw = parsed as { [k: string]: unknown };
  const m: Message = {
    id: typeof raw.id === "string" || typeof raw.id === "number" ? raw.id : null,
    method: typeof raw.method === "string" ? raw.method : undefined,
    params: typeof raw.params === "object" && raw.params !== null && !Array.isArray(raw.params) ? (raw.params as { [k: string]: Json }) : undefined,
  };
  const { id, method } = m;
  const notification = id === undefined || id === null;
  try {
    switch (method) {
      case "initialize": {
        const asked = m.params?.protocolVersion;
        result(id, {
          protocolVersion: typeof asked === "string" ? asked : "2025-06-18",
          capabilities: { tools: {} },
          serverInfo: { name: "yuktai", title: "YuktAI", version: DOCS_VERSION },
          instructions: `Tools for YuktAI questions, from its own docs. ${PRIVACY}`,
        });
        return;
      }
      case "ping":
        result(id, {});
        return;
      case "tools/list":
        result(id, { tools: TOOLS });
        return;
      case "tools/call": {
        const name = str(m.params?.name);
        const args = (m.params?.arguments ?? {}) as { [k: string]: Json };
        const r = call(name, typeof args === "object" && args !== null ? args : {});
        result(id, { content: [{ type: "text", text: r.text }], isError: r.isError });
        return;
      }
      default:
        if (!notification && !method?.startsWith("notifications/")) failure(id, -32601, `Method not found: ${method}`);
    }
  } catch (error) {
    console.error("[yuktai mcp] request failed:", method, error);
    if (!notification) failure(id, -32603, "Internal error");
  }
}

function serve() {
  // stdout carries only protocol messages; notes go to stderr
  console.error(`[yuktai mcp] ${ABOUT}. ${PRIVACY}`);
  const rl = createInterface({ input: process.stdin });
  rl.on("line", handle);
  rl.on("close", () => process.exit(0));
}

/* ---------- command line ---------- */

const HELP = `${ABOUT}
${PRIVACY}

  yuktai ask "<question>"     answer from the YuktAI docs, with links
  yuktai search "<words>"     the docs sections that have these words
  yuktai fence "<text>"       wrap untrusted text before it goes into a prompt
  yuktai mcp                  serve these as tools to an AI agent (MCP, stdio)
  yuktai install              Windows: install for this user (Programs, PATH, Start menu)
  yuktai uninstall            Windows: remove it again
  yuktai --version

For an AI agent (Claude, VS Code, Cursor…), add an MCP server:
  "yuktai": { "command": "<path to yuktai.exe>", "args": ["mcp"] }

Docs: ${SITE}/`;

/* ---------- Windows: install with one double-click ---------- */

const WINDOWS = process.platform === "win32";
// %LOCALAPPDATA%\Programs\YuktAI: per user, no administrator rights needed
const installDir = () => `${process.env.LOCALAPPDATA ?? `${process.env.USERPROFILE ?? "C:"}\\AppData\\Local`}\\Programs\\YuktAI`;
const installedExe = () => `${installDir()}\\yuktai.exe`;
const same = (a: string, b: string) => a.replace(/\//g, "\\").toLowerCase() === b.replace(/\//g, "\\").toLowerCase();
const isInstalledCopy = () => WINDOWS && same(process.execPath, installedExe());

// PATH, the Start menu entry and "Apps & features" are set by Windows' own
// PowerShell; the paths go in as environment variables, never inside the script text.
const PS_INSTALL = `
$ErrorActionPreference = 'Stop'
$dir = $env:YK_DIR; $exe = $env:YK_EXE
$path = [Environment]::GetEnvironmentVariable('Path', 'User')
if (-not (($path -split ';') -contains $dir)) {
  [Environment]::SetEnvironmentVariable('Path', ((@($path, $dir) | Where-Object { $_ }) -join ';'), 'User')
}
$lnk = Join-Path ([Environment]::GetFolderPath('Programs')) 'YuktAI.lnk'
$s = (New-Object -ComObject WScript.Shell).CreateShortcut($lnk)
$s.TargetPath = $exe; $s.WorkingDirectory = $dir; $s.Description = 'YuktAI: answers from the YuktAI docs'; $s.Save()
$key = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\YuktAI'
New-Item -Path $key -Force | Out-Null
$values = @{ DisplayName = 'YuktAI'; DisplayVersion = $env:YK_VER; Publisher = 'Yuktishaalaa (Sandeep Miriyala)';
  InstallLocation = $dir; DisplayIcon = $exe; UninstallString = ('"' + $exe + '" uninstall'); URLInfoAbout = $env:YK_SITE }
foreach ($k in $values.Keys) { New-ItemProperty -Path $key -Name $k -Value $values[$k] -PropertyType String -Force | Out-Null }
New-ItemProperty -Path $key -Name NoModify -Value 1 -PropertyType DWord -Force | Out-Null
New-ItemProperty -Path $key -Name NoRepair -Value 1 -PropertyType DWord -Force | Out-Null
`;

const PS_UNINSTALL = `
$dir = $env:YK_DIR
$path = [Environment]::GetEnvironmentVariable('Path', 'User')
if ($path) { [Environment]::SetEnvironmentVariable('Path', ((($path -split ';') | Where-Object { $_ -and $_ -ne $dir }) -join ';'), 'User') }
Remove-Item -Force -ErrorAction SilentlyContinue (Join-Path ([Environment]::GetFolderPath('Programs')) 'YuktAI.lnk')
Remove-Item -Recurse -Force -ErrorAction SilentlyContinue 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\YuktAI'
`;

function powershell(script: string) {
  execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", script], {
    stdio: "inherit",
    env: { ...process.env, YK_DIR: installDir(), YK_EXE: installedExe(), YK_VER: DOCS_VERSION, YK_SITE: SITE },
  });
}

function install(): boolean {
  if (!WINDOWS) {
    console.log("Install is for Windows. On macOS or Linux: chmod +x the file and move it to a folder on your PATH, e.g. /usr/local/bin/yuktai");
    return false;
  }
  try {
    mkdirSync(installDir(), { recursive: true });
    if (!isInstalledCopy()) copyFileSync(process.execPath, installedExe());
    powershell(PS_INSTALL);
    console.log(`\nInstalled: ${installedExe()}`);
    console.log("- Start menu: YuktAI");
    console.log("- In a new terminal: yuktai ask \"<question>\"");
    console.log("- Remove it: Settings > Apps > YuktAI, or yuktai uninstall");
    return true;
  } catch (error) {
    console.error("[yuktai install] failed:", error);
    console.error("If YuktAI is open in another window, close it and try again.");
    return false;
  }
}

function uninstall(): boolean {
  if (!WINDOWS) {
    console.log("Nothing to uninstall: on macOS or Linux, delete the file.");
    return false;
  }
  try {
    powershell(PS_UNINSTALL);
    // the running file can't delete itself: a small cmd waits for it to close, then removes the folder
    if (existsSync(installDir())) {
      const child = spawn("cmd.exe", ["/c", "ping -n 3 127.0.0.1 >nul & rmdir /s /q \"%YK_DIR%\""], {
        detached: true,
        stdio: "ignore",
        env: { ...process.env, YK_DIR: installDir() },
      });
      child.unref();
    }
    console.log("YuktAI is removed: PATH, Start menu, Apps & features, and its folder.");
    return true;
  } catch (error) {
    console.error("[yuktai uninstall] failed:", error);
    return false;
  }
}

/** Ask questions in this window until an empty line (what the Start menu entry opens). */
function chat(rl: ReturnType<typeof createInterface>, done: () => void) {
  console.log("\nAsk a question about YuktAI. Press Enter on an empty line to close.");
  const next = () =>
    rl.question("\n> ", (q: string) => {
      if (!q.trim()) {
        done();
        return;
      }
      console.log(`\n${answer(q).text}`);
      next();
    });
  next();
}

/** A double-click on Windows: offer to install, then ask questions. */
function welcome() {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const close = () => {
    rl.close();
    process.exit(0);
  };
  rl.on("close", () => process.exit(0));
  console.log(`${ABOUT}\n${PRIVACY}`);
  if (isInstalledCopy()) {
    chat(rl, close);
    return;
  }
  rl.question("\nInstall YuktAI on this computer (Start menu and PATH, for you only)? [Y/n] ", (a: string) => {
    if (!/^\s*n/i.test(a)) install();
    else console.log("Not installed. You can still use this file as it is.");
    chat(rl, close);
  });
}

function main(argv: string[]) {
  const [cmd, ...rest] = argv;
  const text = rest.join(" ");
  switch (cmd) {
    case "mcp":
      serve();
      return;
    case "ask": {
      const r = answer(text);
      console.log(r.text);
      process.exitCode = r.found ? 0 : 1;
      return;
    }
    case "search": {
      const r = find(text);
      console.log(r.text);
      process.exitCode = r.found ? 0 : 1;
      return;
    }
    case "fence":
      if (!text) {
        console.error('Give the text: yuktai fence "<text>"');
        process.exitCode = 2;
        return;
      }
      console.log(fence(text));
      return;
    case "install":
      process.exitCode = install() ? 0 : 1;
      return;
    case "uninstall":
      process.exitCode = uninstall() ? 0 : 1;
      return;
    case "--version":
    case "-v":
    case "version":
      console.log(ABOUT);
      return;
    case undefined:
      // Windows: a double-click opens its own window, so offer to install and stay open
      if (WINDOWS) welcome();
      else console.log(HELP);
      return;
    case "help":
    case "--help":
    case "-h":
      console.log(HELP);
      return;
    default:
      console.error(`Unknown command "${cmd}".\n\n${HELP}`);
      process.exitCode = 2;
  }
}

main(process.argv.slice(2));
