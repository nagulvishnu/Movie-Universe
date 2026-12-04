import assert from "node:assert/strict";
import { discover } from "./lib/discover.mjs";

const base = process.env.SMOKE_BASE_URL || "http://127.0.0.1:3000";
const { registry } = discover({ write: false, syncArt: false });
async function check(route, status = 200, method = "GET") {
  const response = await fetch(new URL(route, base), { method, signal: AbortSignal.timeout(30000) });
  assert.equal(response.status, status, `${method} ${route}`);
  console.log(`${response.status} ${method} ${route}`);
  return response;
}
for (const route of ["/", "/explore", "/movies", "/collections", "/genres", "/continue", "/about"]) await check(route);
assert.deepEqual(await (await check("/api/health")).json(), { ok: true });
await check("/api/dev/refresh", 404, "POST");
for (const movie of registry.movies.filter((m) => m.status === "ready")) {
  await check(`/movie/${movie.id}`);
  await check(`/watch/${movie.id}`);
  if (movie.type === "web") {
    const file = await check(`/movies/${movie.id}/index.html`, 200, "HEAD");
    assert.match(file.headers.get("content-type") || "", /text\/html/);
    await check(`/movies/${movie.id}`);
  }
}
await check("/movie/nonexistent-film", 404);
await check("/watch/nonexistent-film", 404);
await check("/movies/nonexistent-film/index.html", 404);
console.log("Production HTTP smoke checks passed.");
