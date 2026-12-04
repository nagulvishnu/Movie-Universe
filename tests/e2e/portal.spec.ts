import { test, expect } from "@playwright/test";

const film = "threejs-cinematic-film-development";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("mu:prefs:v1", JSON.stringify({ introSeen: true, reducedMotion: "on", quality: "low" }));
  });
});

test("catalogue has five films, filters follow external URL changes, search traps/restores focus", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/explore");
  await expect(page.getByText("5 movies", { exact: true })).toBeVisible();
  await page.getByRole("textbox", { name: "Search movies" }).fill("skinwalker");
  await expect(page.getByText(/1 movie matching/)).toBeVisible();
  await page.evaluate(() => window.history.pushState(null, "", "/explore?status=unavailable&sort=title"));
  await expect(page.getByText("0 movies", { exact: true })).toBeVisible();
  await page.evaluate(() => window.history.back());
  await expect(page.getByText(/1 movie matching/)).toBeVisible();
  await page.getByRole("textbox", { name: "Search movies" }).focus();
  await page.keyboard.press("Control+k");
  const search = page.getByRole("combobox", { name: "Search", exact: true });
  await expect(search).toBeFocused();
  await search.fill("survivors");
  await expect(page.getByRole("dialog", { name: "Search movies" }).getByRole("option")).toHaveCount(1);
  await page.keyboard.press("Shift+Tab");
  await expect(page.getByRole("button", { name: /See all results/ })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(search).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Search movies" })).not.toBeVisible();
  await expect(page.getByRole("textbox", { name: "Search movies" })).toBeFocused();
  expect(errors).toEqual([]);
});

test("invalid saved state and unavailable WebGL leave the catalogue usable", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("mu:bookmarks:v1", '{"ids":null}');
    localStorage.setItem("mu:history:v1", '{"broken":null}');
    localStorage.setItem("mu:prefs:v1", '{"volume":"bad","introSeen":true}');
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: Parameters<typeof getContext>) {
      if (String(args[0]).startsWith("webgl")) return null;
      return getContext.apply(this, args);
    } as typeof getContext;
  });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/explore");
  await expect(page.getByText("5 movies", { exact: true })).toBeVisible();
  await expect(page.locator(".css-universe")).toBeVisible();
  await page.getByRole("textbox", { name: "Search movies" }).fill("egypt");
  await expect(page.getByText(/1 movie matching/)).toBeVisible();
  expect(errors).toEqual([]);
});

test("iframe loads and only its own messages update real progress/completion", async ({ page }) => {
  await page.goto(`/watch/${film}`);
  const frameElement = page.locator("iframe");
  await expect(frameElement).toBeVisible();
  await expect(page.frameLocator("iframe").locator("body")).toContainText(/TWO\s*SURVIVORS/i);
  await page.evaluate(() => window.postMessage({ protocol: "movie-universe/1", type: "progress", position: 900, duration: 1800 }, window.location.origin));
  let saved = await page.evaluate((id) => JSON.parse(localStorage.getItem("mu:history:v1") || "{}")[id], film);
  expect(saved.position).toBeUndefined();
  const frame = await frameElement.elementHandle().then((handle) => handle?.contentFrame());
  if (!frame) throw new Error("Movie iframe missing");
  await frame.evaluate(() => window.parent.postMessage({ protocol: "movie-universe/1", type: "progress", position: 900, duration: 1800 }, window.location.origin));
  await expect.poll(() => page.evaluate((id) => JSON.parse(localStorage.getItem("mu:history:v1") || "{}")[id]?.position, film)).toBe(900);
  await frame.evaluate(() => window.parent.postMessage({ protocol: "movie-universe/1", type: "ended" }, window.location.origin));
  await expect.poll(() => page.evaluate((id) => JSON.parse(localStorage.getItem("mu:history:v1") || "{}")[id]?.completed, film)).toBe(true);
  saved = await page.evaluate((id) => JSON.parse(localStorage.getItem("mu:history:v1") || "{}")[id], film);
  expect(saved.duration).toBe(1800);
  expect(saved.position).toBe(1800);
});

test("missing hosted output shows retry UI rather than a blank iframe", async ({ page }) => {
  await page.route(`**/movies/${film}/index.html`, (route) => route.fulfill({ status: 404, body: "missing" }));
  await page.goto(`/watch/${film}`);
  await expect(page.getByRole("alert").filter({ hasText: "This world won" })).toContainText("HTTP 404");
  await expect(page.getByRole("button", { name: "Retry", exact: true })).toBeVisible();
  await expect(page.locator("iframe")).toHaveCount(0);
});

test("production HTTP routes, movie assets and health checks", async ({ baseURL }) => {
  const { spawnSync } = await import("node:child_process");
  const result = spawnSync(process.execPath, ["scripts/smoke.mjs"], {
    encoding: "utf8", env: { ...process.env, SMOKE_BASE_URL: baseURL },
  });
  expect(result.status, result.stderr || result.stdout).toBe(0);
});

for (const [id, title] of [
  ["3d-animated-movie-prompt", /BEFORE\s*THE\s*LAST\s*GOODBYE/i],
  ["egyptian-mythology-film-production", /EGYPT/i],
  ["skinwalker-horror-movie-development", /SKINWALKER/i],
  ["the-last-call-movie-development", /LAST\s*CALL/i],
] as const) {
  test(`embedded movie boots: ${id}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(`/watch/${id}`);
    await expect(page.frameLocator("iframe").locator("#root")).toContainText(title, { timeout: 20000 });
    if (id === "skinwalker-horror-movie-development") {
      const movie = page.frameLocator("iframe");
      await movie.getByRole("button", { name: /Sound & Settings/ }).click();
      const downloading = page.waitForEvent("download");
      await movie.getByRole("button", { name: "Download dialogue sheet" }).click();
      expect((await downloading).suggestedFilename()).toBe("skinwalker-dialogue-sheet.txt");
    }
    expect(errors).toEqual([]);
  });
}
