// A stand-in for the Python API (backend/) for browser tests, made with vercel-labs/emulate.
//   npm run emulate:api        → http://127.0.0.1:8100/api/health
// npm run test:e2e starts it by itself (playwright.config.ts), so pages are tested with data
// on any computer and in CI, without Python. It answers the same /api/* addresses with the
// same sample orders as backend/app/orders.py (same numbers, row by row). Agents and RAG need
// the real API: here they answer 503, like an API that is not running.
// When you add an endpoint to backend/app/main.py, add the same address here.
import { createEmulator, defineEmulator } from "emulate";

const TOTAL = 2_500_000;
const FIRST = ["Aarav", "Lakshmi", "Ravi", "Priya", "Arjun", "Sita", "Kiran", "Ananya", "Vikram", "Meera",
  "Rahul", "Divya", "Suresh", "Kavya", "Manoj", "Sneha", "Arun", "Pooja", "Naveen", "Deepa",
  "Rohan", "Anjali", "Sanjay", "Nithya", "Imran", "Fatima", "John", "Mary", "Harpreet", "Gurpreet"];
const LAST = ["Reddy", "Sharma", "Rao", "Iyer", "Naidu", "Patel", "Kumar", "Singh", "Menon", "Nair",
  "Gupta", "Das", "Khan", "Joshi", "Varma", "Pillai", "Chowdary", "Bose", "Mehta", "Thomas"];
const CITIES = ["Hyderabad", "Bengaluru", "Chennai", "Mumbai", "Delhi", "Pune", "Kolkata",
  "Visakhapatnam", "Vijayawada", "Kochi", "Jaipur", "Ahmedabad"];
const START = Date.UTC(2024, 0, 1);
const MASK = (1n << 64n) - 1n;

// splitmix64, exactly as in backend/app/orders.py
function mix(n) {
  n = (n + 0x9e3779b97f4a7c15n) & MASK;
  n = ((n ^ (n >> 30n)) * 0xbf58476d1ce4e5b9n) & MASK;
  n = ((n ^ (n >> 27n)) * 0x94d049bb133111ebn) & MASK;
  return n ^ (n >> 31n);
}
const part = (seed, k) => Number(mix(BigInt(seed) * 8n + BigInt(k))) / 2 ** 64;

export function order(index) {
  const seed = index + 2026;
  const day = new Date(START + Math.floor(part(seed, 4) * 731) * 86_400_000).toISOString().slice(0, 10);
  return {
    id: `ORD-${String(index + 1).padStart(7, "0")}`,
    customer: `${FIRST[Math.floor(part(seed, 0) * FIRST.length)]} ${LAST[Math.floor(part(seed, 1) * LAST.length)]}`,
    city: CITIES[Math.floor(part(seed, 2) * CITIES.length)],
    amount: Math.round((99 + part(seed, 3) * 49_900) * 2) / 2,
    date: day,
    paid: part(seed, 5) < 0.72,
  };
}

const notRunning = (c) => c.json({ detail: "Agents and RAG need the real Python API (npm run dev:api)." }, 503);

export const api = defineEmulator({
  name: "yuktai-api",
  state: () => ({}),
  setup({ app }) {
    app.get("/api/health", (c) => c.json({ status: "ok", app: "{{title}}", python: "emulated" }));
    app.get("/api/orders", (c) => {
      const q = new URL(c.req.url).searchParams;
      const page = Math.max(1, Number(q.get("page") ?? 1) || 1);
      const size = Math.min(500, Math.max(1, Number(q.get("size") ?? 25) || 25));
      const pages = Math.ceil(TOTAL / size);
      if (page > pages) return c.json({ detail: `There are ${pages} pages of ${size}.` }, 404);
      const start = (page - 1) * size;
      const rows = Array.from({ length: Math.min(size, TOTAL - start) }, (_, i) => order(start + i));
      return c.json({ total: TOTAL, page, size, pages, rows });
    });
    app.get("/api/orders/:id", (c) => {
      const n = Number(String(c.req.param("id")).replace(/^ORD-/, ""));
      if (!Number.isInteger(n) || n < 1 || n > TOTAL) return c.json({ detail: `No order ${c.req.param("id")}.` }, 404);
      return c.json(order(n - 1));
    });
    app.get("/api/agents/status", (c) => c.json({ groq: false, mode: "free" }));
    app.post("/api/agents/grid", notRunning);
    app.post("/api/rag/ask", notRunning);
    app.get("/api/db/health", (c) => c.json({ configured: false, ok: false, message: "DATABASE_URL is not set (the app works without a database)." }));
  },
});

// npm run emulate:api
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("api.mjs")) {
  const port = Number(process.env.EMULATOR_PORT || 8100);
  const server = await createEmulator({ service: api, port });
  console.log(`[emulate] Python API stand-in: ${server.url}/api/health`);
  const stop = async () => {
    await server.close();
    process.exit(0);
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
}
