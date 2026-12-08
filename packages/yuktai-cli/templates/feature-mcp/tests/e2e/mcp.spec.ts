// MCP server at /api/mcp: lists its tools and answers a call (no browser needed).
import { expect, test, type APIRequestContext } from "@playwright/test";

const HEADERS = { "Content-Type": "application/json", Accept: "application/json, text/event-stream", "mcp-protocol-version": "2025-06-18" };

async function rpc(request: APIRequestContext, method: string, params: Record<string, unknown> = {}) {
  const res = await request.post("/api/mcp", { headers: HEADERS, data: { jsonrpc: "2.0", id: 1, method, params } });
  expect(res.status()).toBe(200);
  const body = await res.text();
  // Streamable HTTP answers as JSON or as one server-sent event
  return JSON.parse(body.trim().startsWith("{") ? body : (body.match(/^data: (.*)$/m)?.[1] ?? "{}"));
}

test("MCP: tools are listed", async ({ request }) => {
  const names = (await rpc(request, "tools/list")).result.tools.map((t: { name: string }) => t.name);
  expect(names).toEqual(expect.arrayContaining(["about_app", "find_page"]));
});

test("MCP: find_page answers with addresses", async ({ request }) => {
  const r = await rpc(request, "tools/call", { name: "find_page", arguments: {} });
  expect(r.result.content[0].text).toContain("/");
});
