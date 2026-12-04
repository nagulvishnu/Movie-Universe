#!/usr/bin/env node
// Movie Universe CLI
//
//   node scripts/movies.mjs discover            Refresh the registry (manifests only, fast)
//   node scripts/movies.mjs list                Print discovery report
//   node scripts/movies.mjs build [id ...]      Build movies SEQUENTIALLY into public/movies/<id>/
//       --strict                                Fail if any movie is invalid, missing or fails to build
//       --include-drafts                        Local development only; never use for a release
//       --force                                 Ignore the build cache
//       --keep-going                            Do not stop at the first failed movie
//   node scripts/movies.mjs clean <id>          Remove hosted output + cache for one movie
//
// Safety rules: one movie at a time, one lock file (no concurrent builds), per-movie cache so
// unchanged movies are skipped, output isolated to public/movies/<id>/ (id is validated).

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { discover, summarize, ROOT, MOVIES_DIR, PUBLIC_MOVIES } from "./lib/discover.mjs";
import { fingerprint, installFingerprint, acquireBuildLock, publishOutput } from "./lib/build-utils.mjs";

const CACHE_DIR = path.join(ROOT, ".movie-cache");
const LOCK_FILE = path.join(CACHE_DIR, "build.lock");

const log = (m = "") => console.log(m);
const tag = (s) => `[movies] ${s}`;

function printReport(registry) {
  log(tag(`discovered ${registry.movies.length} movie slot(s): ` + JSON.stringify(summarize(registry))));
  for (const m of registry.movies) {
    const mark = { ready: "✔", unbuilt: "◌", missing: "·", invalid: "✘", draft: "~", disabled: "-" }[m.status] || "?";
    log(`  ${mark} ${m.id.padEnd(28)} ${m.status.padEnd(9)} ${m.status === "ready" ? "" : m.statusReason}`);
  }
  for (const d of registry.diagnostics) {
    if (d.level === "error" || d.level === "warning") log(tag(`${d.level.toUpperCase()} ${d.folder}: ${d.message}`));
  }
}

function acquireLock() {
  const release = acquireBuildLock(LOCK_FILE);
  process.on("exit", release);
  process.on("SIGINT", () => process.exit(130));
  process.on("SIGTERM", () => process.exit(143));
}

function run(cmd, cwd, env) {
  log(tag(`$ ${cmd}   (in ${path.relative(ROOT, cwd) || "."})`));
  const r = spawnSync(cmd, { cwd, shell: true, stdio: "inherit", env: { ...process.env, ...env } });
  if (r.status !== 0) throw new Error(`Command failed (exit ${r.status}): ${cmd}`);
}

function dirSize(dir) {
  let total = 0;
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else total += fs.statSync(p).size;
    }
  };
  walk(dir);
  return total;
}

function buildCommandFor(movie) {
  const b = movie.build;
  if (b.buildCommand) return b.buildCommand;
  switch (b.adapter) {
    case "vite":
      // --base makes every asset URL resolve from /movies/<id>/ without touching the movie's own config.
      return `npx vite build --base=${movie.hostPath} --outDir ${b.outputDir}`;
    case "cra":
      return "npm run build";
    case "next-export":
      return "npx next build";
    case "static":
      return null;
    default:
      return "npm run build";
  }
}

function buildOne(movie, force) {
  const dir = path.join(MOVIES_DIR, movie.id);
  const target = path.join(PUBLIC_MOVIES, movie.id);
  const cacheFile = path.join(CACHE_DIR, `${movie.id}.json`);
  const fp = crypto.createHash("sha1").update(fingerprint(dir, movie.build.adapter === "static" ? null : movie.build.outputDir)).update(JSON.stringify(movie.build)).digest("hex");

  if (!force && fs.existsSync(path.join(target, "index.html")) && fs.existsSync(cacheFile)) {
    try {
      if (JSON.parse(fs.readFileSync(cacheFile, "utf8")).fingerprint === fp) {
        log(tag(`✔ ${movie.id}: unchanged, skipping (cache hit)`));
        return "cached";
      }
    } catch {}
  }

  const started = Date.now();
  log(tag(`▶ building ${movie.id} (adapter: ${movie.build.adapter})`));
  const env = {
    ...movie.build.env,
    MOVIE_ID: movie.id,
    MOVIE_BASE_PATH: movie.hostPath,
    MOVIE_BASE_PATH_NO_SLASH: movie.hostPath.replace(/\/$/, ""),
    VITE_BASE: movie.hostPath,
    BASE_PATH: movie.hostPath.replace(/\/$/, ""),
    NEXT_PUBLIC_BASE_PATH: movie.hostPath.replace(/\/$/, ""),
    PUBLIC_URL: movie.hostPath.replace(/\/$/, ""),
    NODE_ENV: "production",
  };

  if (movie.build.adapter !== "static" && fs.existsSync(path.join(dir, "package.json"))) {
    const installCache = path.join(CACHE_DIR, `${movie.id}.install.json`);
    let installed = "";
    try { installed = fs.readFileSync(installCache, "utf8"); } catch {}
    if (!fs.existsSync(path.join(dir, "node_modules")) || installed !== installFingerprint(dir)) {
      const install =
        movie.build.installCommand ||
        (fs.existsSync(path.join(dir, "package-lock.json")) ? "npm ci --no-audit --no-fund" : "npm install --no-audit --no-fund");
      // NODE_ENV=production would skip devDependencies (vite etc.), so install without it.
      run(install, dir, { ...env, NODE_ENV: "development" });
      fs.writeFileSync(installCache, installFingerprint(dir));
    }
  }
  const cmd = buildCommandFor(movie);
  if (cmd) run(cmd, dir, env);

  const out = path.resolve(dir, movie.build.outputDir);
  if (!fs.existsSync(path.join(out, "index.html"))) {
    throw new Error(`Build finished but ${path.relative(ROOT, path.join(out, "index.html"))} does not exist. Check build.outputDir in movie.json.`);
  }

  // Isolated output: only ever writes inside public/movies/<id>/ (id is validated by discovery).
  publishOutput(out, target);

  const html = fs.readFileSync(path.join(target, "index.html"), "utf8");
  const rootAbs = [...html.matchAll(/(?:src|href)=["'](\/(?!\/)[^"']*)["']/g)].map((m) => m[1]).filter((u) => !u.startsWith(movie.hostPath));
  if (rootAbs.length) {
    log(tag(`⚠ ${movie.id}: index.html references root-absolute URLs that will not resolve under ${movie.hostPath}:`));
    for (const u of rootAbs.slice(0, 5)) log(`     ${u}`);
    log(tag("  Fix: set the build base path (Vite: base './' or --base; CRA: homepage; Next: basePath). See movies/README.md."));
  }

  fs.mkdirSync(CACHE_DIR, { recursive: true });
  fs.writeFileSync(cacheFile, JSON.stringify({ fingerprint: fp }));
  log(tag(`✔ ${movie.id}: built in ${((Date.now() - started) / 1000).toFixed(1)}s, ${(dirSize(target) / 1048576).toFixed(1)} MB → public/movies/${movie.id}/`));
  return "built";
}

const [, , command = "list", ...rest] = process.argv;
const flags = new Set(rest.filter((a) => a.startsWith("--")));
const ids = rest.filter((a) => !a.startsWith("--"));

if (command === "discover" || command === "list") {
  const { registry } = discover();
  printReport(registry);
} else if (command === "build") {
  acquireLock();
  const { registry } = discover();
  printReport(registry);
  const strict = flags.has("--strict") || process.env.MOVIES_STRICT === "1";
  if (ids.some((id) => !registry.movies.some((m) => m.id === id))) {
    throw new Error("Unknown movie id requested. Use the list command to see valid ids.");
  }
  // Draft/disabled/removed movies must not survive in a production deployment as public assets.
  const includeDrafts = flags.has("--include-drafts");
  if (includeDrafts && process.env.NODE_ENV === "production") throw new Error("Cannot publish drafts in production.");
  const publishable = new Set(registry.movies.filter((m) => m.type === "web" && (m.status === "ready" || m.status === "unbuilt" || (includeDrafts && m.status === "draft"))).map((m) => m.id));
  if (fs.existsSync(PUBLIC_MOVIES)) for (const entry of fs.readdirSync(PUBLIC_MOVIES)) {
    if (!publishable.has(entry)) fs.rmSync(path.join(PUBLIC_MOVIES, entry), { recursive: true, force: true });
  }
  if (strict && registry.movies.some((m) => m.status === "invalid" || m.status === "missing")) {
    throw new Error("Release blocked: invalid or missing movies in the registry.");
  }
  let candidates = registry.movies.filter((m) => m.type === "web" && (m.status === "unbuilt" || m.status === "ready" || (includeDrafts && m.status === "draft")));
  if (ids.length) candidates = candidates.filter((m) => ids.includes(m.id));
  candidates = candidates.filter((m) => m.sourcePresent);
  if (candidates.length === 0) {
    log(tag("nothing to build (no movie sources present). The portal will report missing movies gracefully."));
  } else {
    const results = [];
    for (const m of candidates) {
      try {
        results.push([m.id, buildOne(m, flags.has("--force"))]);
      } catch (e) {
        console.error(tag(`✘ ${m.id}: ${e.message}`));
        results.push([m.id, "failed"]);
        if (!flags.has("--keep-going")) break;
      }
    }
    const { registry: after } = discover();
    log(tag("summary: " + results.map(([i, r]) => `${i}=${r}`).join(", ")));
    log(tag("registry: " + JSON.stringify(summarize(after))));
    // Direct CLI use can degrade gracefully; release scripts always opt into strict failures.
    if (results.some(([, r]) => r === "failed") && strict) process.exit(1);
  }
} else if (command === "clean") {
  acquireLock();
  for (const id of ids) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) continue;
    fs.rmSync(path.join(PUBLIC_MOVIES, id), { recursive: true, force: true });
    fs.rmSync(path.join(CACHE_DIR, `${id}.json`), { force: true });
    fs.rmSync(path.join(CACHE_DIR, `${id}.install.json`), { force: true });
    log(tag(`cleaned ${id}`));
  }
  discover();
} else {
  console.error(tag(`unknown command "${command}". Use: discover | list | build | clean`));
  process.exit(1);
}
