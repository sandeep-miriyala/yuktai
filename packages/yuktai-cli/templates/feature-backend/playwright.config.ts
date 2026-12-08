// Browser tests: npm run test:e2e
// Install the browser once:  npx playwright install chromium
// The Testing Agent (npm run agent:test) runs these too and explains failures.
//
// The Python API is not needed: tests/emulate/api.mjs (vercel-labs/emulate) answers the same
// /api/* requests on port 8100 with the same sample data, so every page is tested with data,
// on any computer and in CI. Set TEST_REAL_API=1 to test against the real API instead.
import { defineConfig, devices } from "@playwright/test";

const EMULATOR = "http://127.0.0.1:8100";
const real = Boolean(process.env.TEST_REAL_API);

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 120_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "html",
  use: {
    baseURL: process.env.TEST_BASE_URL || "http://localhost:3000",
    trace: "retain-on-failure",
    // another Chrome (an offline computer, a company image): PW_CHROMIUM_PATH=/path/to/chrome
    launchOptions: process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
  webServer: process.env.TEST_BASE_URL
    ? undefined
    : [
        ...(real ? [] : [{ command: "npm run emulate:api", url: `${EMULATOR}/api/health`, reuseExistingServer: true, timeout: 30_000 }]),
        {
          // the site, without starting the real Python API; it calls the emulator instead
          command: "npm run dev -- --no-api",
          url: "http://localhost:3000",
          reuseExistingServer: true,
          timeout: 180_000,
          env: real ? {} : { NEXT_PUBLIC_API_URL: EMULATOR },
        },
      ],
});
