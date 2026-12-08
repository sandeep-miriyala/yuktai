// package.json for the new app. Versions are pinned to releases that were tested together.
import { writeFileSync } from "node:fs";
import { join } from "node:path";

export const VERSIONS = {
  next: "16.4.5",
  react: "19.3.0",
  yuktai: "6.0.4",
  askPage: "1.0.2",
  typescript: "^5",
  typesNode: "^22",
  typesReact: "^19",
  eslint: "^9",
  playwright: "1.64.1",
  // MCP server (--features mcp): Vercel's mcp-handler on the official MCP SDK v2 (needs zod 4.2+)
  mcpHandler: "2.5.0",
  mcpServer: "2.4.0",
  zod: "^4.2.0",
  // Stand-in for the Python API in browser tests (vercel-labs/emulate)
  emulate: "0.15.0",
};

export function writePackageJson(dir, o) {
  const pkg = {
    name: o.name,
    version: "0.1.0",
    private: true,
    type: "module",
    scripts: {
      dev: "yuktai dev",
      build: "yuktai build",
      lint: "eslint",
      test: "node --test",
      "test:e2e": "playwright test",
      ...((o.output ?? "static") === "server" ? { start: "yuktai start" } : {}),
      ...(o.features.includes("backend") ? { "dev:api": "yuktai api", "test:api": "yuktai api-test", "agent:test": "yuktai agent-test", assistant: "yuktai assistant", "emulate:api": "node tests/emulate/api.mjs" } : {}),
    },
    dependencies: {
      "@yuktishaalaa/ask-page": VERSIONS.askPage,
      "@yuktishaalaa/yuktai": VERSIONS.yuktai,
      next: VERSIONS.next,
      react: VERSIONS.react,
      "react-dom": VERSIONS.react,
      ...(o.features.includes("mcp") ? { "mcp-handler": VERSIONS.mcpHandler, "@modelcontextprotocol/server": VERSIONS.mcpServer, zod: VERSIONS.zod } : {}),
    },
    devDependencies: {
      "@types/node": VERSIONS.typesNode,
      "@types/react": VERSIONS.typesReact,
      "@types/react-dom": VERSIONS.typesReact,
      eslint: VERSIONS.eslint,
      "eslint-config-next": VERSIONS.next,
      typescript: VERSIONS.typescript,
      yuktai: `^${o.cliVersion}`,
      // browser tests for every page (npm run test:e2e)
      "@playwright/test": VERSIONS.playwright,
      ...(o.features.includes("backend") ? { emulate: VERSIONS.emulate } : {}),
    },
  };
  writeFileSync(join(dir, "package.json"), JSON.stringify(pkg, null, 2) + "\n");
}
