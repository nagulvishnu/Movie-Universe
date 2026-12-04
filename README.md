# Movie Universe

A local-first cinematic catalogue and playback hub for independently developed 3D web films.
The Next.js hub discovers manifests and hosts each React/Vite movie as its own same-origin iframe application.
No database, account service or paid API is required.

## Requirements and quick start

Use **Node.js 22** (`.nvmrc` pins the tested release) and npm.

```sh
npm ci
npm run movies:build       # installs and builds the five independent movies
npm run dev -- --hostname 0.0.0.0
```

For production:

```sh
npm run build             # STRICT movie builds, then the Next.js hub
npm start -- --hostname 0.0.0.0
```

Vercel uses the same root build command. Cinzel and Manrope are self-hosted through Fontsource packages;
Google Fonts access is not needed during builds or browser visits. Font licences ship with those packages.

## Checks

```sh
npm run check             # hub lint + TypeScript + regression tests
npm run movies:check      # all movie typechecks + available timeline validators (build/install first)
npm audit                 # audit root; each movie also has its own lockfile to audit
npx playwright install chromium
npm run test:e2e          # Chromium browser checks; starts a production server if needed
npm run test:smoke        # HTTP checks against a running production server on port 3000
```

`npm run build:hub` builds only the portal, intentionally without movie output. This is useful for portal-only work,
but is not a full release. `npm run build` blocks on missing/invalid films or any movie build failure.
CI runs root checks, the full build, movie checks, all dependency audits and browser/HTTP regression tests.
For HTTP checks use `SMOKE_BASE_URL` to target a different server. For browser tests use `PLAYWRIGHT_BASE_URL`;
otherwise Playwright starts the production server. A custom Chromium binary can be supplied through
`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` (normally unnecessary).

## Structure

- `src/app/`: catalogue, detail, watch and API routes.
- `src/components/ui/`: browsing, accessibility, generated artwork and playback shell.
- `src/components/universe/`: optional Three.js background, quality/motion controls and CSS fallback.
- `src/lib/`: pure catalogue utilities, validated local persistence and audio.
- `scripts/`: manifest discovery, build orchestration and verification.
- `movies/`: five independent applications, each with its own manifest and dependency lockfile.
- `tests/`: storage/build regression tests and Playwright browser tests.

See [movies/README.md](movies/README.md) for the manifest and integration contract.

## Build and cache behaviour

Discovery remains shallow and cheap. Movie **builds**, separately, hash source/configuration/assets and lockfile
contents; source edits invalidate the cache automatically. Generated output and dependency directories are excluded.
Dependency installs are repeated when package/lockfile inputs change. `--force` always rebuilds.

Movie output is staged before replacing the previous hosted version. An exclusively created lock prevents simultaneous
build/clean operations. If a process crashes without releasing `.movie-cache/build.lock`, confirm no movie build is
running before removing that lock. Do not delete a live build's lock.

Published output for disabled, draft or removed films is pruned by the standard build. A local-only preview may use
`node scripts/movies.mjs build --include-drafts`; never deploy that output. Production mode rejects that flag.

## Persistence and trust

Bookmarks, preferences and progress stay in the current browser's localStorage, with runtime validation and
in-memory fallback when storage is blocked. There is no cross-device sync. Web movies own their resume behaviour;
the hub records their reported progress but does not invent a seek protocol. Native videos resume from saved positions.
HLS currently requires native browser support.

**Only trusted, repository-reviewed movies may be hosted here.** Same-origin scripted frames can access shared
origin resources; iframe sandboxing is not an untrusted-code security boundary. Permissions are limited to scripting,
same-origin storage, pointer lock, user-initiated downloads (for dialogue sheets), fullscreen and autoplay. Use a separate origin and a redesigned messaging contract
before supporting third-party uploads. Hiding a movie from the catalogue is not an authentication mechanism.

`/api/health` is a liveness probe, not a film-readiness check. `/api/dev/refresh` is disabled in production.

## Review history

[PROJECT_ANALYSIS_REPORT.md](PROJECT_ANALYSIS_REPORT.md) records the original audit and a remediation addendum.
No repository-wide licence has been selected; obtain the owner's permission before redistribution and retain all
third-party licence notices. Film narration can use browser speech synthesis; consistent recorded voice acting is
not bundled or guaranteed.
