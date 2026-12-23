# Existing game port audit — 23 Dec 2026

## Imported locally
- **High Water** — gthawani-del/Genregames, main `b50e76d5f29bc29cb38af010487e4c449ce50213`, `high-water/`. Copied its original HTML, WebGL scene, encounter rules, sound, styles, encounter tests and 5 original images into `public/arcade-ports/high-water/index.html`. All source blobs were checked against GitHub SHA before adding one Arcade return link. About 476 KiB installed. Complete one-room, turn-based encounter, two endings and replay; retains its native action button (44px minimum) and Space/keyboard. Direct path: `/arcade-ports/high-water/index.html`. Node tests `node --test public/arcade-ports/high-water/encounter.test.mjs`: 2/2 pass.
- **Pelagic** — gthawani-del/3dworlds, main `ac302b5875be4cda3d861b6a445dd424de3b7196`, `experiences/pelagic-water-world/dist/`. Copied original deployable WebGPU HTML, WebGL compatibility JS, licenses, and upstream experience README to `public/arcade-ports/pelagic/`. Blob hashes matched before adding one Arcade return link. About 700 KiB installed. Retains attribution to Noniv's MIT-licensed Abyssal Garden and locally bundled Three.js; no remote assets and no paid runtime dependency. This is free exploration, not a scored submarine game. Direct path `/arcade-ports/pelagic/index.html?renderer=webgl` forces existing WebGL fallback, while plain path uses upstream WebGPU when present. Native swim/drag/rise/sink controls retained.
- No separate build required: Vite copies its public directory into the output unchanged. These are extra preserved experiences, not substitutes for the 20 core playable titles.

## Existing in the target repo
- Marine Drive, Sea Link and Urban Downhill are already independent deployed routes. Preserve their code/controls directly; don't duplicate assets, modify simulations or invent ports.
- Procedural neon-bike and formula are new original races rather than remakes.

## Checked and deferred
- **3dworlds/cyclerace — Starry Nights**: complete 362m timed lap, five tokens, autoride. Existing external source has 25+ MiB of glTF buffers/rig and texture assets, plus its bundled Three runtime. Different ride from Urban Downhill but expensive to duplicate; keep separate pending approval for large asset import. Do not call this ported.
- **3dworlds/field-world (Vaayu / Agnichalak / Shesh)**: source category describes cinematic playback/reveals and scene exploration, not skill-based competitive games. Not substituted for fighter, tank and space arcade modes.
- **3dworlds/experiences/aerion**: fictional aircraft brand experience, no flight game. Not ported.
- **Genregames/pumping-station**: earlier fixed-camera horror experiment; High Water imported instead of adding a near-duplicate.
- **Livegames** (main `3c492ce556ef3d289c977d97b721e553fdcf47c4`): Dragon Tiger game/studio, not relevant to arcade 3D's requested genres.
- **earthracer** (main `a958959ab7a2c07b07610a4e3832628aeaaa9a1b`): Marine Drive proof-of-concept uses Rapier WASM and public Overpass data fetch; existing Mumbai Kart Racing route supersedes it for this catalogue. Avoid adding online dependency or duplicating game.
- **MumbaikartRacer** (main `de6df3f736528cb40985cb8d1cd4eefef7f0252f`): older kart code with separate TS codebase. Existing Sea Link/Marine Drive are available.
- **Other prior projects mentioned as demos/sites:** no verified source in this audit, not labelled ported. Existing external Sites/projects remain unchanged.

## QA boundaries
The system Chromium wrapper lacked its executable, so QA used Sparticuz Chromium via Playwright and SwiftShader software WebGL, with Vite in the same shell/network namespace. Mobile landscape emulation, 844×390, hasTouch=true, DPR=1: High Water loaded, touch entered gallery and turned wheel; Pelagic WebGL fallback loaded, touch entered exploration and held Rise. No page or HTTP errors in either smoke. Actual runtime capture files: public/arcade-covers/high-water.webp and pelagic.webp. Both High Water endings passed simulation tests, but only opening/turn was exercised through Chromium. Physical phone, sustained FPS, and subjective game feel remain unverified. Directory-form URLs on Vite dev hit fallback, so use explicit index.html paths.

## Native route QA (candidate Vite production preview)
Playwright Chromium via Sparticuz / ANGLE SwiftShader, emulated landscape 660×380, touch and DPR 1. These are synthetic tests, not physical-device performance benchmarks.

| Game | Actual input and observed state | Result |
|---|---|---|
| Marine Drive | Opened auto-race route, waited for HUD speed 28, held actual CDP left and boost touches; afterward HUD speed 158 km/h | PASS launch/movement, native touch dispatch; first run had speed zero after contacts, retry observed speed gain; no page/HTTP/console errors |
| Sea Link | Opened race setup, reviewed, launched, skipped intro, waited for controls, held actual CDP gas touch; HUD 51 km/h | PASS launch and acceleration, no page/HTTP/console errors |
| Urban Downhill | Start, actual CDP pedal and right-steer touches; simulation reported 10.205 m, 24 km/h, off-course crash and Retry overlay | PASS launch, real movement and failure state; successful finish covered by baseline simulation tests only, no page/HTTP/console errors |

Runtime WebP captures are stored in public/arcade-covers/mumbai-street.webp, kart-racing.webp, and downhill-cycling.webp; they are actual gameplay images, not concept art. Neither physical phones nor a sustained FPS target have been verified.

Urban Downhill catalogue cover was subsequently replaced with the active-race canvas at 0.625 s, 0.637 m, 2.29 m/s, phase `racing`, following actual CDP pedal touch. The existing debug readback called `step(0,false)` to redraw without advancing simulation, then `image()` in the same task to read the WebGL frame. No synthetic artwork or overlay manipulation.
