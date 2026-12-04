# Movie Universe — Project Analysis Report

**Review date:** 4 December 2026  
**Repository:** `nagulvishnu/Movie-Universe`  
**Reviewed branch:** `arena/a9684b83-movie-universe`  
**Base commit:** `24dd3df29f34341974f891e4c15718df0a1e7fe2`

## Remediation addendum — 4 December 2026

The original audit below is retained as historical evidence. The subsequent remediation on this branch addressed
the confirmed defects and added automated checks; the original failing results no longer describe the current checkout.

### Completed

- Aligned all planned IDs with existing manifests: discovery now reports **exactly five ready films**, no missing placeholders.
- Resolved all lint errors and the ARIA warning. Imperative external Three.js mutations have a documented,
  file-scoped immutability-rule exception; ordinary React code retains the rule. Lint now fails on warnings too.
- Updated Next.js/eslint-config-next to 16.5.0, patched cross-spawn dependency trees, and removed unused
  PostgreSQL/Drizzle template dependencies and configuration. Final audits across all six projects report **zero vulnerabilities**.
- Replaced Google Fonts build-time downloads with locally bundled Fontsource packages; full production builds now pass.
- Made `npm run build` perform strict, sequential movie builds followed by the hub; Vercel uses the same command.
- Replaced metadata-stat caching with source-content hashing, including assets/configuration/lockfiles;
  changed dependency inputs trigger reinstall. Added exclusive build locks and staged output publication.
- Standard builds prune draft, disabled and removed movie outputs; development-only draft inclusion is explicit.
- Corrected completion timing in all five bridges and the hub, preserving real durations for older messages.
- Added runtime validation/clamping for preferences, bookmarks and history, and handled storage-clear events.
- Made all catalogue filters consistently follow URL navigation, and added search focus trapping/restoration,
  background inertness and listbox/combobox semantics.
- Added bounded/abortable entry-file preflight; corrected native-video progress opt-in, resume and subtitle switching.
- Reduced optional iframe privileges, stopped the portal WebGL background during film viewing, and protected
  the romance movie's initial progress read when storage is unavailable.
- Added root onboarding/runtime documentation, updated movie integration docs, 15 regression tests,
  9 browser/HTTP checks and a GitHub Actions verification workflow.

### Final verification executed locally

| Check | Result |
| --- | --- |
| Clean root lockfile installation (`npm ci`) | Passed |
| Full production build (five movies + hub) | Passed |
| Hub/test TypeScript and ESLint | Passed; zero warnings/errors |
| All five movie TypeScript checks | Passed |
| Existing three timeline/audio-manifest validators | Passed |
| Unit/build regression tests | 15 passed |
| Chromium browser/HTTP tests against production server | 9 passed |
| Dependency audits, root plus five movies | Zero vulnerabilities at verification time |
| Registry discovery | Five ready films, no diagnostics |

The Chromium checks were run with a sandbox-local browser binary/software rendering because this environment
has no system Chrome. They cover startup screens and integration flows, not every minute of all five movies.
The committed CI workflow has not been run on GitHub during this session; its equivalent checks were run locally.

### Explicit remaining product/design limitations

- Same-origin movie applications are trusted code, not safely isolated third-party uploads.
- Web movies own their resume state; no new central seek protocol was invented.
- HLS requires native support; universal HLS playback would be an additional feature.
- Recorded voice acting, cross-device sync, a repository-wide licensing decision and comprehensive
  device/accessibility/performance certification require separate product decisions or testing.
- Single-file delivery remains intentional; no unmeasured performance optimisation or media redesign was introduced.

---

## 1. Executive summary

Movie Universe is a **local-first discovery and playback portal for independently built, real-time 3D web films**. It is not a conventional video-streaming backend. A Next.js hub presents a cinematic catalogue; five separate React/Vite applications render the films in the browser and are hosted inside same-origin iframes.

**Overall assessment:** a sound, modular foundation with working movie build pipelines, but release readiness is not yet established. The highest-impact issues are duplicate catalogue placeholders, failing lint checks, dependency advisories, and incomplete automated integration coverage. The hub production build could not finish in this environment because Google Fonts downloads are blocked; this is an environment-dependent failure, not proof that deployment fails elsewhere.

### Verified results

| Check | Result |
| --- | --- |
| Root dependency installation (`npm ci --no-audit --no-fund`) | Passed |
| Hub TypeScript (`npm run typecheck`) | Passed |
| Hub ESLint (`npm run lint`) | **Failed: 9 errors, 1 warning** |
| All five movie production builds | Passed |
| TypeScript checks in all five movie projects | Passed |
| Existing validators in Skinwalker, The Last Call, Two Survivors | All passed |
| Hub production build (`npm run build`) | **Blocked by failed Cinzel/Manrope downloads from Google Fonts** |
| Discovery after movie builds | **5 ready films + 5 missing placeholders**, no manifest diagnostics |
| Root dependency audit, including dev dependencies | **1 critical + 5 moderate vulnerable package entries** |
| Root production-only audit | **1 moderate package entry: Next.js** |

No application source or dependency versions were changed during this review. Dependencies were installed and ignored build outputs were generated to execute checks. This report is the deliverable.

## 2. Architecture and technology

### High-level flow

```text
movies/<id>/movie.json + movies/_planned.json
                  |
          scripts/lib/discover.mjs
                  |
     src/generated/movies.registry.json
                  |
       Next.js server-side catalogue
                  |
   Client-side browsing, search, preferences
                  |
               /watch/<id>
                  |
      same-origin iframe / native video
                  |
  postMessage progress -> hub localStorage
```

### Main stack

| Layer | Implementation |
| --- | --- |
| Hub framework | Next.js 16.4.2, App Router |
| UI | React 19.2.6, TypeScript 5.9.3, Tailwind CSS 4 |
| Hub visuals | Three.js 0.170, React Three Fiber, custom shaders |
| Animation/icons | Framer Motion, Lucide |
| Movie applications | Vite 7.3.7, React 19, Three.js 0.187; some use React Three Fiber |
| Persistence | Browser localStorage; no active database integration found |
| Audio | Web Audio procedural sound/music and browser speech synthesis; recorded-audio extension points |
| Deployment | Vercel configuration; movies built and copied into Next.js `public/` |

The different Three.js versions are isolated by the independent applications; version divergence is not automatically a compatibility defect.

### Repository organisation

- `src/app/`: home, explore, movies, collections, genres, continue watching, about, detail and watch routes; health and development-refresh APIs.
- `src/components/ui/`: catalogue, cards, generated artwork, search, viewing shell and navigation.
- `src/components/universe/`: shared cinematic background, scene state and rendering fallback.
- `src/lib/`: registry access, metadata/search utilities, audio and persistent stores.
- `scripts/`: shallow manifest discovery and sequential per-movie build orchestration.
- `movies/`: five independent applications, integration template and planned lineup.

The tracked repository contains **299 files**, including approximately **32,595 lines across 252 TS/TSX/JS/MJS/CSS files**. This is an approximate source-size measure, not a complexity or coverage score.

## 3. Implemented functionality

- Search across titles, genres, tags and descriptions, including a keyboard-triggered search palette.
- Catalogue filters, sorting, metadata-driven collections and related-film selection.
- Movie detail pages with status-aware playback links.
- Generated thematic artwork when poster assets are absent.
- Local bookmarks, recently opened films and reported playback progress.
- Same-origin iframe playback for independent web applications.
- Native MP4/WebM playback and native-browser HLS detection; no cross-browser HLS library.
- Fullscreen controls, reload/retry, entry-file preflight and load timeout.
- Optional subtitle messaging and native video tracks.
- Cinematic introduction, ambient audio, quality controls and reduced-motion preference handling.
- WebGL detection, CSS fallback and a scene error boundary.

These features were identified in source. Their presence should not be read as a completed browser acceptance test.

## 4. Movie inventory and build results

| Film | Actual folder ID | Production HTML size* | Additional validation |
| --- | --- | ---: | --- |
| Two Survivors | `threejs-cinematic-film-development` | 969 kB | 42 scenes; 24m 28.4s; validator passed |
| Before the Last Goodbye | `3d-animated-movie-prompt` | 1,595 kB | TypeScript and build passed |
| The Gods of Ancient Egypt | `egyptian-mythology-film-production` | 1,534 kB | TypeScript and build passed |
| The Skinwalker | `skinwalker-horror-movie-development` | 970 kB | 34 scenes; 28m 25s; validator passed |
| The Last Call | `the-last-call-movie-development` | 1,463 kB | 35 scenes; 30m 52.6s; validator passed |

*Rounded Vite output sizes before compression; not video media sizes. These applications use `vite-plugin-singlefile` to inline their JavaScript/CSS into HTML. The five installs/builds completed sequentially in approximately 58 seconds in this sandbox; deployment timings will vary.

The existing validators check screenplay/timeline and audio-manifest consistency, not rendered visual quality or full-duration playback. Skinwalker's validator reports six intentionally permitted dialogue overlaps shorter than one second.

## 5. Prioritised findings

### F1 — High: duplicate planned catalogue entries

**Evidence:** `movies/_planned.json`, `scripts/lib/discover.mjs`, and discovery output.

The planned IDs are `two-survivors`, `the-skinwalker`, `the-last-call`, `before-the-last-goodbye` and `gods-of-ancient-egypt`. None matches the corresponding actual movie folder ID. Discovery joins planned entries by exact ID and therefore treats these as five additional, absent films.

**Impact:** the catalogue contains ten entries for five underlying films, with misleading unavailable duplicates. Counts, collections and search results are affected. The first planned entry can also occupy prominent catalogue positions despite being unavailable.

**Recommendation:** align planned IDs with current folder/manifests, or remove fulfilled planned placeholders. Add an integration assertion for the intended catalogue inventory and duplicate titles.

### F2 — High release-gate issue: hub lint fails

**Evidence:** `npm run lint` reports 9 errors and 1 warning.

Affected files include:
- `CatalogBrowser.tsx`, `Intro.tsx`, `UniverseProvider.tsx`: synchronous state updates in effects.
- `Scene.tsx`: React immutability-rule violations involving Three.js objects/uniforms.
- `DetailView.tsx:119`: `aria-disabled` is unsupported on `role="note"`.

**Impact:** an ESLint-based CI gate currently fails. These diagnostics do not by themselves establish nine runtime defects; imperative Three.js mutation needs a more targeted policy than ordinary immutable React state.

**Recommendation:** simplify state synchronisation where appropriate; use refs/encapsulation for external rendering objects and narrowly justified lint overrides where required. Fix the ARIA mismatch rather than globally disabling rules.

### F3 — High maintenance priority: dependency advisories

**Evidence:** fresh `npm audit --json` executions on the installed lockfiles.

- Root: 6 affected package entries, including critical `cross-spawn` and moderate `next`/Drizzle-tooling entries.
- Root production-only: moderate Next.js advisory entry only.
- Romance, Egypt and Last Call movie projects: one critical `cross-spawn` entry each.
- Skinwalker and Two Survivors movie projects: zero audit entries at review time.

The root `cross-spawn@7.0.6` is brought in through ESLint. Reported critical advisories concern Windows command/argument injection, not a demonstrated remotely exploitable route in this Linux-hosted application. Multiple package entries in a dependency chain are not independent exploit demonstrations. Audit suggested Next.js 16.5.0 as a fix for the installed Next.js version; validate the current supported patched release before upgrading.

**Recommendation:** update affected dependency trees across all six lockfiles, rerun checks, and remove unused database tooling. Do not apply `npm audit fix --force` blindly: the Drizzle fix suggestion includes a major-version change/downgrade.

### F4 — Medium: hub production build depends on external font access

**Evidence:** `src/app/layout.tsx` imports Cinzel and Manrope through `next/font/google`; `npm run build` fails fetching both.

This sandbox restricts outbound hosts and cannot reach Google Fonts. Therefore the complete production bundle was **not validated**. The failure is reproducible here, but may not occur in a deployment environment with font access.

**Recommendation:** self-host approved font files using `next/font/local`, or explicitly document/provide build-time network access. Rerun the complete production build afterwards.

### F5 — Medium: local and deployment build commands differ

**Evidence:** `package.json`, `vercel.json`, `movies/README.md`.

`npm run build` runs only `next build`. Vercel runs `node scripts/movies.mjs build && next build`. On a fresh checkout, the standard root build does not produce movie playback assets.

Additionally, movie failures return a successful CLI exit by default, and the build stops after the first failure unless `--keep-going` is supplied. This is documented graceful-degradation behaviour, but means a green deployment can still have missing movies.

**Recommendation:** expose clearly named hub-only and full-site scripts. For releases that require all films, run the movie step with `MOVIES_STRICT=1` and `--keep-going`, then assert the expected ready-film inventory.

### F6 — Medium: movie source edits can reuse stale build output

**Evidence:** `scripts/movies.mjs` fingerprint logic and documented cache semantics.

The cache uses size/mtime of manifests, package files and lockfiles plus build configuration, not movie source content. Editing only a screenplay/component can result in a cache hit when output/cache is retained.

**Recommendation:** enforce the documented `build.version` bump/`--force` workflow, or use a reliable content/revision-based input fingerprint. This is an explicit design trade-off rather than an undocumented implementation mistake.

### F7 — Medium: completion messages overwrite real progress duration

**Evidence:** all movie bridges send `ended()` without duration; `Viewer.tsx` substitutes `duration = 1` when handling it.

**Impact:** the hub replaces actual playback position/duration with `1/1` on completion. The completed flag remains true, but recorded timeline values become inaccurate.

**Recommendation:** include total duration in `ended`, preserve the last known duration, or mark completion without replacing valid timing data.

### F8 — Medium: same-origin movie content is trusted code, not isolated untrusted content

**Evidence:** `Viewer.tsx` iframe uses `allow-scripts` and `allow-same-origin`, plus several additional capabilities. The integration documentation explicitly requires trusted, repository-owned movies.

**Impact:** movie applications share the hub origin/storage and must not be treated as safely sandboxed third-party uploads. Draft filtering is also catalogue visibility, not access control: the CLI builds draft candidates and static outputs can be reachable directly if deployed.

**Recommendation:** retain repository review as the trust boundary; avoid untrusted uploads. For untrusted content or private drafts, use a separate origin with a revised messaging/storage design and authenticated access where needed. Review optional iframe permissions and introduce a compatible CSP/Permissions-Policy incrementally; single-file scripts affect CSP design.

### F9 — Medium: insufficient automated integration coverage

**Evidence:** no committed CI workflow or hub unit/end-to-end test suite found. Only three of the five movie projects expose timeline validators. Hub TypeScript/ESLint intentionally exclude movie applications, and the CLI Vite builds do not run their TypeScript checks.

**Recommendation:** add CI covering root lint/typecheck, all movie typechecks/builds, existing validators, manifest tests and a small browser smoke suite. Prioritise catalogue uniqueness, static asset availability, iframe messaging, blocked WebGL, storage failures and direct/deep-link navigation.

## 6. Additional observations

### Strengths

- Independent movie builds avoid merging engines and conflicting dependency graphs.
- Shallow manifest discovery is inexpensive and provides deterministic ordering and useful unavailable states.
- Registry reading is server-only; browser components receive selected metadata rather than directly importing the registry module.
- TypeScript strict mode is enabled, and all six application typechecks passed.
- Hub postMessage checks validate both origin and the actual iframe window.
- Persistent state catches unavailable storage/JSON parse failures and supports cross-tab updates.
- WebGL background is lazy-loaded, with bounded device pixel ratio, demand-driven rendering, hidden-tab checks and quality degradation.
- Security headers already include `nosniff`, same-origin framing and a referrer policy.
- `movies/README.md` documents the integration contract and important limitations well.

### Improvement opportunities

- **Storage schema validation:** syntactically valid but wrongly shaped localStorage data is merged without validation; for example, an invalid bookmark `ids` value can break `.includes()` consumers. Validate persisted records and clamp progress/volume values.
- **Search dialog accessibility:** it focuses the input and supports Escape/arrows, but lacks a visible focus-trap/return-focus implementation and complete combobox/listbox semantics. Perform keyboard and screen-reader testing.
- **Filter state:** `CatalogBrowser.tsx` follows URL changes for query/genre but not status/sort. Derive all filters consistently from validated URL values and test browser navigation.
- **Completion/resume semantics:** the hub does not issue seek/resume commands. Current web movies maintain their own progress, so resume depends on each implementation rather than a central playback contract. Document this and test each movie.
- **Native-video subtitles/progress:** subtitle choice relies on track `default` rather than explicit `TextTrack.mode` control, and native-video handlers save progress even when the manifest flag is false. Verify these extension paths before adding video entries; current films are all web apps.
- **Audio delivery:** the three validated films declare zero recorded voice assets. Synthesised speech is intentional, but voice quality/availability depends on browser/device. Film quality should not be equated with production voice acting.
- **Caching:** single-file movie builds place their main payload in `index.html`, so the configured immutable `/assets/` rule does not cache that payload. Profile repeat navigations before deciding whether single-file delivery remains appropriate.
- **Build robustness:** the lock uses an existence check followed by a write, not exclusive atomic creation. Strengthen it if multiple build initiators are possible; consider staging output before replacement.
- **Template leftovers:** the root package name is still `nextjs-postgresql-template`. Drizzle/pg dependencies and `drizzle.config.json` remain although no active database layer exists; the configured `src/db/schema.ts` file is absent. The localhost credentials are template defaults, not evidence of a live exposed database.
- **Project onboarding:** there is no root README, Node version declaration/engines field, or tracked licence file. Add a hub/full-build guide, supported runtime, architecture notes and explicit licensing.
- **Observability:** `/api/health` reports process availability only, not readiness of deployed films. Keep liveness separate from release-time content validation.

## 7. Recommended next steps

### Before the next release

1. Reconcile planned and actual film IDs; assert exactly the intended five titles.
2. Resolve lint errors and the ARIA warning.
3. Update/remediate flagged dependencies and remove unused database tooling.
4. Make the production build reproducible with local fonts or approved font access.
5. Run a strict full-site build plus all six typechecks and three validators in CI.
6. Smoke-test catalogue/detail/watch routes and embedded playback in a real browser.

### Next iteration

1. Correct completion timing and define/test the resume contract.
2. Validate stored data and URL filters.
3. Improve modal keyboard/focus behaviour and video subtitle switching.
4. Add root documentation, runtime pinning and a licensing decision.

### Longer-term

1. Test WebGL/audio on low-end mobile devices and Safari as well as Chromium/Firefox.
2. Profile parse time, frame rate, memory and repeated scene transitions before changing bundle strategy.
3. Add recorded voice assets if consistent cinematic narration is a product requirement.
4. Introduce cross-origin hosting only if the product needs a stronger content trust boundary.

## 8. Scope and limitations

This review combined source/configuration inspection, clean dependency installation, all five movie builds, six TypeScript checks, root lint, three existing movie validators, six dependency audits and a hub production-build attempt. Early validator attempts before movie dependencies were installed could not run; the final runs after installation passed.

No visual browser automation, accessibility audit tool, GPU benchmark, full-duration movie playback, deployed-site assessment or penetration test was performed. Existing technical/visual QA reports in individual movie folders are historical documents, not new test evidence. The production build stopped at Google Fonts retrieval, so subsequent build stages and production routing remain unverified. Dependency-audit results are a point-in-time registry assessment and do not by themselves establish application exploitability.
