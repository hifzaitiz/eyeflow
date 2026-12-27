/**
 * Site-wide tests: every page loads clean, every link resolves, and the
 * navigation works at mobile width.
 */
const { test, expect } = require("@playwright/test");

const PAGES = [
  "/index.html",
  "/how-it-works.html",
  "/recipe.html",
  "/lab.html",
  "/fitts.html",
];

for (const path of PAGES) {
  test(`${path} loads with no console errors or failed requests`, async ({ page }) => {
    const problems = [];
    page.on("console", (m) => {
      if (m.type() === "error") problems.push(`console: ${m.text()}`);
    });
    page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
    page.on("requestfailed", (r) => {
      // The camera is never granted in tests, so media requests are
      // expected to fail; everything else is a real problem.
      if (!r.url().includes("blob:")) problems.push(`request: ${r.url()}`);
    });

    await page.goto(path);
    await page.waitForLoadState("networkidle");
    expect(problems).toEqual([]);
  });

  test(`${path} has no broken internal links`, async ({ page, request }) => {
    await page.goto(path);
    const hrefs = await page.$$eval("a[href]", (as) =>
      as.map((a) => a.getAttribute("href")).filter(
        (h) => h && !h.startsWith("#") && !h.startsWith("http") && !h.startsWith("mailto:")
      )
    );
    for (const href of new Set(hrefs)) {
      const res = await request.get("/" + href.replace(/^\//, ""));
      expect(res.status(), `${href} from ${path}`).toBeLessThan(400);
    }
  });
}

test("navigation collapses to a toggle on mobile and opens", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/index.html");

  const toggle = page.locator(".nav-toggle");
  const menu = page.locator(".nav ul");

  await expect(toggle).toBeVisible();
  await expect(menu).toBeHidden();

  await toggle.click();
  await expect(menu).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
});

test("the current page is marked in the navigation", async ({ page }) => {
  await page.goto("/how-it-works.html");
  await expect(page.locator('.nav ul a[aria-current="page"]')).toHaveText("How it works");
});
