/**
 * The interaction rules themselves — the part of the project that is
 * actually being examined. These assert the behaviour the design claims:
 * a selection needs the full dwell time, and leaving early cancels it.
 */
const { test, expect } = require("@playwright/test");

test.describe("hero dwell probe", () => {
  test("completes a selection after the full dwell time", async ({ page }) => {
    await page.goto("/index.html");
    const target = page.locator("#target");
    const box = await target.boundingBox();

    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await expect(target).toHaveClass(/armed/);

    // Not yet: well short of the 1000 ms threshold.
    await page.waitForTimeout(300);
    await expect(target).not.toHaveClass(/done/);

    await expect(target).toHaveClass(/done/, { timeout: 2000 });
    await expect(page.locator("#hint")).toHaveText("selected");
    await expect(page.locator("#elapsed")).toHaveText("1000");
  });

  test("cancels when the pointer leaves early, and says so", async ({ page }) => {
    await page.goto("/index.html");
    const target = page.locator("#target");
    const box = await target.boundingBox();

    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(250);
    await page.mouse.move(box.x - 150, box.y - 150);

    await expect(target).not.toHaveClass(/done/);
    await expect(page.locator("#hint")).toHaveText("left early, nothing happened");
    await expect(page.locator("#elapsed")).toHaveText("0");
  });

  test("the millisecond readout and the ruler bar advance together", async ({ page }) => {
    await page.goto("/index.html");
    const box = await page.locator("#target").boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(450);

    // Both values must come out of the SAME frame. Reading them with two
    // separate calls lets the dwell clock advance in between, so the test
    // ends up measuring its own round-trip latency and fails on a busy
    // machine even though the page is perfectly in sync.
    const { ms, pct } = await page.evaluate(() => ({
      ms: parseInt(document.querySelector("#elapsed").textContent, 10),
      pct: parseFloat(document.querySelector("#probefill").style.width),
    }));

    expect(ms).toBeGreaterThan(200);
    expect(ms).toBeLessThan(1000);
    // The bar is a drawing of the same clock, so it must agree with it.
    expect(Math.abs(pct - ms / 10)).toBeLessThan(4);
  });
});

test.describe("recipe reader (camera-free preview)", () => {
  test("walks forward through all eight steps and back again", async ({ page }) => {
    await page.goto("/recipe.html?preview=1");
    await expect(page.locator("#step-no")).toHaveText("Step 1 of 8");

    for (let i = 2; i <= 8; i++) {
      await page.locator("#a-next").click();
      await expect(page.locator("#step-no")).toHaveText(`Step ${i} of 8`);
    }

    await page.locator("#a-back").click();
    await expect(page.locator("#step-no")).toHaveText("Step 7 of 8");
  });

  test("Back is disabled on the first step", async ({ page }) => {
    await page.goto("/recipe.html?preview=1");
    await expect(page.locator("#a-back")).toBeDisabled();
  });

  test("the ingredients drawer opens and items can be ticked off", async ({ page }) => {
    await page.goto("/recipe.html?preview=1");
    await page.locator("#a-ing").click();

    const items = page.locator(".ing");
    await expect(items.first()).toBeVisible();
    await expect(items).toHaveCount(11);

    await items.nth(0).click();
    await items.nth(1).click();
    await expect(page.locator(".ing.checked")).toHaveCount(2);
  });
});

test.describe("measurement harness", () => {
  test("demo mode reports a fit, a plot and a per-condition table", async ({ page }) => {
    await page.goto("/fitts.html?demo=1");

    await expect(page.locator("#results")).toHaveClass(/is-active/);
    await expect(page.locator("#fit-eq")).toContainText("MT =");
    await expect(page.locator("#fit-eq")).toContainText("R²");
    await expect(page.locator("#plot svg")).toBeVisible();

    // Nine conditions, so nine rows in the summary table.
    await expect(page.locator("#table tbody tr")).toHaveCount(9);
    await expect(page.locator(".kpi")).toHaveCount(5);
  });

  test("the setup screen offers all nine conditions", async ({ page }) => {
    await page.goto("/fitts.html");
    await expect(page.locator("#plan")).toContainText("9 conditions");
  });
});

test.describe("test lab (camera-free preview)", () => {
  test("clicking the highlighted tile scores a hit and moves the target", async ({ page }) => {
    await page.goto("/lab.html?preview=1");

    const target = page.locator(".tile.target");
    await expect(target).toHaveCount(1);
    const firstIndex = await target.getAttribute("data-index");

    await target.click();
    await expect(page.locator("#sc-hits")).not.toHaveText("0");
    await expect(page.locator(".tile.target")).not.toHaveAttribute("data-index", firstIndex);
  });

  test("the tuning sliders update their readouts", async ({ page }) => {
    await page.goto("/lab.html?preview=1");

    await expect(page.locator("#v-dwell")).toHaveText("1000");

    await page.locator("#s-dwell").fill("1500");
    await page.locator("#s-dwell").dispatchEvent("input");

    await expect(page.locator("#v-dwell")).toHaveText("1500");
  });
});
