import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const GENERATED = new Set(["node_modules", ".git", ".next", ".movie-cache", "coverage"]);

/** Hash actual inputs, not their timestamps. Discovery remains a cheap, shallow scan. */
export function fingerprint(dir, outputDir = "dist") {
  const hash = crypto.createHash("sha256");
  const output = outputDir ? path.resolve(dir, outputDir) : null;
  function walk(folder) {
    for (const entry of fs.readdirSync(folder, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const file = path.join(folder, entry.name);
      if (GENERATED.has(entry.name) || file === output || entry.name.endsWith(".tsbuildinfo")) continue;
      if (entry.isSymbolicLink()) throw new Error(`Symlinked build inputs are not supported: ${file}`);
      if (entry.isDirectory()) walk(file);
      else {
        hash.update(path.relative(dir, file)).update("\0");
        hash.update(crypto.createHash("sha256").update(fs.readFileSync(file)).digest());
      }
    }
  }
  walk(dir);
  return hash.digest("hex");
}

export function installFingerprint(dir) {
  const hash = crypto.createHash("sha256");
  for (const file of ["package.json", "package-lock.json", "yarn.lock", "pnpm-lock.yaml"]) {
    const full = path.join(dir, file);
    if (fs.existsSync(full)) hash.update(file).update(fs.readFileSync(full));
  }
  return hash.digest("hex");
}

/** Exclusive creation: a competing process can never steal/remove a live builder's lock. */
export function acquireBuildLock(file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const token = `${process.pid}:${crypto.randomUUID()}`;
  try {
    fs.writeFileSync(file, token, { flag: "wx" });
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    throw new Error(`Build lock exists at ${file}. Wait for the other build; if it crashed, remove this file after confirming no build is running.`);
  }
  return () => {
    try {
      if (fs.readFileSync(file, "utf8") === token) fs.rmSync(file);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  };
}

/** Copy completely before touching the previous hosted version; restore it if promotion fails. */
export function publishOutput(source, target) {
  const staging = `${target}.staging-${process.pid}`;
  const backup = `${target}.backup-${process.pid}`;
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.rmSync(staging, { recursive: true, force: true });
  try {
    fs.cpSync(source, staging, { recursive: true });
    if (fs.existsSync(target)) fs.renameSync(target, backup);
    try {
      fs.renameSync(staging, target);
    } catch (error) {
      if (fs.existsSync(backup)) fs.renameSync(backup, target);
      throw error;
    }
    fs.rmSync(backup, { recursive: true, force: true });
  } finally {
    fs.rmSync(staging, { recursive: true, force: true });
  }
}
