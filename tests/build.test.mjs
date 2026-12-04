import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { fingerprint, acquireBuildLock, publishOutput } from "../scripts/lib/build-utils.mjs";
import { discover } from "../scripts/lib/discover.mjs";

const cli = fileURLToPath(new URL("../scripts/movies.mjs", import.meta.url));
function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "movie-universe-test-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const write = (file, content) => {
    const full = path.join(root, file);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, typeof content === "string" ? content : JSON.stringify(content));
  };
  const run = (...args) => spawnSync(process.execPath, [cli, ...args], { cwd: root, encoding: "utf8", env: { ...process.env, NODE_ENV: "production" } });
  const movie = (id, patch = {}) => {
    write(`movies/${id}/movie.json`, { id, title: id, synopsis: "Test movie", genre: ["Drama"], build: { adapter: "static", outputDir: "public" }, ...patch });
    write(`movies/${id}/public/index.html`, "<html>original</html>");
  };
  return { root, write, run, movie };
}

test("launch catalogue contains only the five real movie IDs", () => {
  const { registry } = discover({ write: false, syncArt: false });
  assert.equal(registry.movies.length, 5);
  assert.equal(new Set(registry.movies.map((m) => m.id)).size, 5);
  assert.ok(registry.movies.every((m) => m.sourcePresent && !["missing", "invalid"].includes(m.status)));
  assert.deepEqual(registry.diagnostics, []);
});

test("source content changes invalidate cache even with identical size and mtime", (t) => {
  const { root, write } = fixture(t);
  write("src/player.ts", "old");
  const file = path.join(root, "src/player.ts");
  const stat = fs.statSync(file);
  const first = fingerprint(root);
  write("src/player.ts", "new");
  fs.utimesSync(file, stat.atime, stat.mtime);
  assert.notEqual(fingerprint(root), first);
  const second = fingerprint(root);
  write("dist/index.html", "generated");
  write("node_modules/package/index.js", "installed");
  assert.equal(fingerprint(root), second);
});

test("build lock rejects competitors and releases only its own lock", (t) => {
  const { root } = fixture(t);
  const lock = path.join(root, "build.lock");
  const release = acquireBuildLock(lock);
  assert.throws(() => acquireBuildLock(lock), /Build lock exists/);
  assert.ok(fs.existsSync(lock));
  release();
  assert.ok(!fs.existsSync(lock));
  const releaseAgain = acquireBuildLock(lock);
  fs.writeFileSync(lock, "another-owner");
  releaseAgain();
  assert.equal(fs.readFileSync(lock, "utf8"), "another-owner");
});

test("publishing failed copy leaves previous output intact", (t) => {
  const { root, write } = fixture(t);
  write("hosted/index.html", "previous");
  assert.throws(() => publishOutput(path.join(root, "missing"), path.join(root, "hosted")));
  assert.equal(fs.readFileSync(path.join(root, "hosted/index.html"), "utf8"), "previous");
  write("next/index.html", "replacement");
  publishOutput(path.join(root, "next"), path.join(root, "hosted"));
  assert.equal(fs.readFileSync(path.join(root, "hosted/index.html"), "utf8"), "replacement");
});

test("CLI rebuilds static source changes and skips unchanged input", (t) => {
  const { root, write, movie, run } = fixture(t);
  movie("film");
  assert.equal(run("build", "--strict").status, 0);
  assert.match(run("build", "--strict").stdout, /cache hit/);
  write("movies/film/public/index.html", "<html>changed</html>");
  const updated = run("build", "--strict");
  assert.equal(updated.status, 0, updated.stderr);
  assert.doesNotMatch(updated.stdout, /cache hit/);
  assert.equal(fs.readFileSync(path.join(root, "public/movies/film/index.html"), "utf8"), "<html>changed</html>");
});

test("strict builds fail on invalid/missing manifests and unknown IDs", (t) => {
  const { write, movie, run } = fixture(t);
  movie("film");
  assert.notEqual(run("build", "unknown", "--strict").status, 0);
  write("movies/_planned.json", [{ id: "missing", title: "Missing", synopsis: "Planned", genre: ["Drama"] }]);
  assert.notEqual(run("build", "--strict").status, 0);
  write("movies/_planned.json", []);
  write("movies/film/movie.json", "not JSON");
  assert.notEqual(run("build", "--strict").status, 0);
});

test("failed movie commands are fatal in strict mode and keep-going builds the next movie", (t) => {
  const { root, write, movie, run } = fixture(t);
  movie("a-broken", { build: { adapter: "custom", outputDir: "dist", installCommand: 'node -e "process.exit(0)"', buildCommand: 'node -e "process.exit(7)"' } });
  write("movies/a-broken/package.json", { name: "test-fixture", private: true });
  movie("z-good");
  const result = run("build", "--strict", "--keep-going");
  assert.notEqual(result.status, 0);
  assert.ok(fs.existsSync(path.join(root, "public/movies/z-good/index.html")));
  assert.ok(!fs.existsSync(path.join(root, ".movie-cache/build.lock")));
});

test("production builds remove stale drafts, disabled and removed movie assets", (t) => {
  const { root, write, movie, run } = fixture(t);
  movie("film");
  movie("draft-film", { status: "draft" });
  movie("disabled-film", { status: "disabled" });
  for (const id of ["draft-film", "disabled-film", "removed-film"]) write(`public/movies/${id}/index.html`, "must not publish");
  const result = run("build", "--strict");
  assert.equal(result.status, 0, result.stderr);
  for (const id of ["draft-film", "disabled-film", "removed-film"]) assert.ok(!fs.existsSync(path.join(root, "public/movies", id)));
  assert.notEqual(run("build", "--include-drafts").status, 0);
});

test("manifest output cannot escape the movie directory", (t) => {
  const { movie, run } = fixture(t);
  movie("film", { build: { adapter: "static", outputDir: "../../outside" } });
  const result = run("build", "--strict");
  assert.notEqual(result.status, 0);
  assert.match(result.stdout, /must stay inside/);
});
