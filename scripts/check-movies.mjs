import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { discover, MOVIES_DIR } from "./lib/discover.mjs";

// Install/build via npm run movies:build first. Typechecking is separate from Vite transpilation.
const { registry } = discover({ write: false, syncArt: false });
let failed = false;
for (const movie of registry.movies.filter((m) => m.sourcePresent && m.type === "web" && !["disabled", "draft", "invalid"].includes(m.status))) {
  const cwd = path.join(MOVIES_DIR, movie.id);
  const pkg = JSON.parse(fs.readFileSync(path.join(cwd, "package.json"), "utf8"));
  for (const script of ["typecheck", "validate"]) {
    if (!pkg.scripts?.[script]) {
      if (script === "typecheck") { console.error(`${movie.id}: missing typecheck script`); failed = true; }
      continue;
    }
    console.log(`\n[movies] ${movie.id}: ${script}`);
    const result = spawnSync(process.platform === "win32" ? "npm.cmd" : "npm", ["run", script], { cwd, stdio: "inherit", shell: process.platform === "win32" });
    if (result.status !== 0) failed = true;
  }
}
if (failed) process.exit(1);
