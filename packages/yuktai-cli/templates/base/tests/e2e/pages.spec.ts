// Every page, found by itself in src/app (pages with [params] are skipped): new pages are tested too.
// Each page: opens (status < 400), no JavaScript errors, one h1, every image has alt, fits a phone.
import { expect, test } from "@playwright/test";
import { readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const APP = join(process.cwd(), "src", "app");

function findPages(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      if (name.startsWith("[") || name.startsWith("_") || name === "api") continue;
      out.push(...findPages(full));
    } else if (/^page\.(tsx|ts|jsx|js|mdx)$/.test(name)) {
      // (groups) do not appear in the address; trailingSlash: true adds the final /
      const parts = relative(APP, dir).split(sep).filter((p) => p && !p.startsWith("("));
      out.push(parts.length ? `/${parts.join("/")}/` : "/");
    }
  }
  return out;
}

const PAGES = findPages(APP).sort();

// The loading screen shows once per tab; tests start after it.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("yuktai-splash", "1"));
});

test("pages were found", () => {
  expect(PAGES).toContain("/");
});

for (const path of PAGES) {
  test(`page ${path}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const res = await page.goto(path);
    expect(res?.status() ?? 0, "status").toBeLessThan(400);
    await expect(page.locator("h1")).toHaveCount(1);
    expect(await page.locator("img:not([alt])").count(), "images without alt").toBe(0);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, "wider than the screen").toBeLessThanOrEqual(1);
    await page.waitForTimeout(300);
    expect(errors, "JavaScript errors").toEqual([]);
  });
}
