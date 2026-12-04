import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("mu:prefs:v1", JSON.stringify({ introSeen: true, reducedMotion: "on", quality: "low" })));
});

test("home hero, genre filters and illustrative posters work together", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Two Survivors");
  await expect(page.locator(".hero-actions").getByRole("link", { name: "Watch film" })).toHaveAttribute("href", "/watch/threejs-cinematic-film-development");
  await page.getByRole("button", { name: "Next featured film" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Before the Last Goodbye");
  await page.getByRole("button", { name: "Previous featured film" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Two Survivors");
  const grid = page.getByTestId("home-film-grid");
  await expect(grid.locator("article")).toHaveCount(5);
  await page.getByRole("group", { name: "Filter featured films" }).getByRole("button", { name: "Horror", exact: true }).click();
  await expect(grid.locator("article")).toHaveCount(1);
  await expect(grid).toContainText("The Skinwalker");
  await page.getByRole("button", { name: "All films", exact: true }).click();
  await expect(grid.locator("article")).toHaveCount(5);
  await grid.scrollIntoViewIfNeeded();
  for (const image of await grid.locator("img").all()) {
    await expect.poll(() => image.evaluate((img) => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  }
  expect(errors).toEqual([]);
});

test("mobile home has no horizontal overflow and all featured actions remain separated", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(page.getByRole("navigation", { name: "Primary" }).getByRole("button", { name: "Close menu" })).toBeVisible();
  await page.getByRole("button", { name: "Close menu" }).click();
  for (let index = 0; index < 5; index++) {
    await expect(page.locator(".hero-actions").getByRole("link", { name: "Watch film" })).toBeVisible();
    const bounds = await page.evaluate(() => ({
      width: innerWidth,
      scroll: document.documentElement.scrollWidth,
      actions: document.querySelector(".hero-actions")!.getBoundingClientRect().bottom,
      pagination: document.querySelector(".hero-bottom")!.getBoundingClientRect().top,
    }));
    expect(bounds.scroll).toBeLessThanOrEqual(bounds.width);
    expect(bounds.actions).toBeLessThan(bounds.pagination);
    await page.getByRole("button", { name: "Next featured film" }).click();
  }
  await page.getByTestId("home-film-grid").scrollIntoViewIfNeeded();
  const watch = page.getByTestId("home-film-grid").getByRole("link", { name: /Watch TWO SURVIVORS/i });
  await expect(watch).toBeVisible();
  expect(await watch.evaluate((element) => getComputedStyle(element).opacity)).toBe("1");
});
