// MCP server: AI apps (Claude, ChatGPT, Cursor, VS Code) can call this app's tools.
//   Address:  /api/mcp   (Streamable HTTP; on Vercel: https://<your-app>.vercel.app/api/mcp)
//   Test:     npm run dev, then  npx @modelcontextprotocol/inspector  → Streamable HTTP → http://localhost:3000/api/mcp
// Made with Vercel's mcp-handler on the official MCP SDK. Tools here only read; there is no login,
// so never return secrets and never add tools that change data without adding OAuth first.
//
// Add a tool: server.registerTool(name, { title, description, inputSchema, annotations }, handler).
// Write the description for the AI model: it reads it to decide when to call your tool.
import { createMcpHandler } from "mcp-handler";
import { z } from "zod";
import config from "@config";
import { NAV, isGroup, type NavLink } from "@/data/site";

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] });

/** Every page in the menu (submenus too) */
const pages = (): NavLink[] => NAV.flatMap((n) => (isGroup(n) ? n.children : [n]));

const handler = createMcpHandler(
  (server) => {
    server.registerTool(
      "about_app",
      {
        title: `About ${config.title}`,
        description: `What ${config.title} is and which features it has. Call this first when someone asks about this app.`,
        inputSchema: z.object({}),
        annotations: { readOnlyHint: true, openWorldHint: false },
      },
      async () => {
        const on = Object.entries(config.features)
          .filter(([, v]) => v)
          .map(([k]) => k);
        return text(`${config.title}\n${config.description}\nFeatures: ${on.join(", ")}`);
      },
    );

    server.registerTool(
      "find_page",
      {
        title: "Find a page",
        description: `Finds pages of ${config.title} by a word in their name or description, with their addresses. Leave the word empty to list every page.`,
        inputSchema: z.object({ word: z.string().max(60).optional().describe("A word to look for, e.g. grid, icons") }),
        annotations: { readOnlyHint: true, openWorldHint: false },
      },
      async ({ word }) => {
        const w = word?.trim().toLowerCase();
        const hits = pages().filter((p) => !w || `${p.label} ${p.hint ?? ""}`.toLowerCase().includes(w));
        if (!hits.length) return text(`No page matches "${word}". Pages: ${pages().map((p) => p.label).join(", ")}`);
        return text(hits.map((p) => `• ${p.label}: ${p.href}${p.hint ? ` (${p.hint})` : ""}`).join("\n"));
      },
    );
  },
  { serverInfo: { name: config.name, version: "1.0.0" } },
);

export { handler as GET, handler as POST, handler as DELETE };
