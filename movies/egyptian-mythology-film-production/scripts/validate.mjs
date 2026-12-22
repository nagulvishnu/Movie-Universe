import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const checks = [
  'movie.json',
  'src/App.tsx',
  'src/film/engine.ts',
  'src/film/timeline.ts',
  'src/film/chapters.ts',
  'src/narration/index.ts',
];

let failed = false;
for (const rel of checks) {
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) {
    console.error(`Missing required file: ${rel}`);
    failed = true;
  }
}

const manifest = JSON.parse(fs.readFileSync(path.join(root, 'movie.json'), 'utf8'));
const distExists = fs.existsSync(path.join(root, 'dist', 'index.html'));
console.log(`Title: ${manifest.title ?? 'unknown'}`);
console.log(`Required source files: ${checks.length}`);
console.log(`Production bundle present: ${distExists}`);

if (failed) process.exit(1);
console.log('\nAll manifest / source checks passed.');
