# Arcade realism V2 candidate — 23 December 2026
Baseline: `0de4d5ec70fcdac2717713e08c8b546e99036f3d`. The five detailed visual slices are formula, fighter-jet, speedboat, tank-combat and bowling. All 17 procedural shared-runtime games inherit the new reusable controls and rendering configuration; three native routes and two additional ports are untouched.

## Verification and release decision
- Production Vite build passed; 130/130 automated tests passed.
- Five real browser gameplay recordings were captured from final build; replayed inputs changed movement, race/flight/water progression, fired projectiles, and caused an eight-pin bowling roll.
- Landscape (844×390 CSS px) and portrait (390×844 CSS px) mobile emulation both verified simultaneous steer + throttle + boost, release, touch cancellation, handedness position swap, and persisted sensitivity. Browser errors: none for those tests. Actual phone testing pending.
- Visual direction is original physically based procedural art, not photographic asset scans. Software performance tier trades reflected environment and geometry quality for interaction.
- Release gate **not passed**: CPU FPS target not consistent, physical device QA and photoreal asset phase pending. Candidate branch only, do not deploy main.

## CPU-only browser measurements
Chromium ANGLE SwiftShader Vulkan CPU renderer. Desktop viewport 960×540, DPR1. Baseline used 960×540 internal render. Initial balanced candidate at the same internal resolution regressed (Formula 5.91, fighter 5.27, speedboat 7.13 FPS). Automatic performance tier uses 672×378 geometry and disables expensive global PBR environment reflection. Six-second actual browser gameplay measurements without video encoding.

| Game | Baseline FPS | Performance first pass FPS | Latest measured FPS | Latest browser aggregate CPU seconds |
|---|---:|---:|---:|---:|
| Apex Formula | 27.91 | 13.32 | 8.35 | 13.43 |
| Afterburn | 36.32 | 25.59 | 25.59 | 38.18 |
| Storm Runner | 25.31 | 26.04 | 26.04 | 40.13 |
| Iron District | 30.77 | 29.16 | 29.16 | 46.79 |
| Tenpin Studio | 49.73 | 29.29 | 29.29 | 49.02 |

Formula was remeasured after low-tier wheel/terrain optimization (46,444 to 31,292 drawn triangles). Host CPU throughput varied substantially; the newer run saw 13.43 aggregate CPU seconds over 6.11 wall seconds versus 29.95 over 6.08 on the prior run. Both runs are retained; do not infer a guaranteed FPS from either. The remaining four benchmarked games and runtime are unchanged in the final rebuild. Captures use actual CDP browser frames with their timestamps re-encoded at 24 fps, not AI video or simulated interpolation; source frame cadence can be lower. These are short, variable shared-host measurements, not a controlled lab or real handset benchmark.

## Next step
Qualify one realistic asset-led game (Formula or Storm Runner) with original or clearly licensed photoreal material assets, optimised glTF/LOD, baked lighting, and an on-device performance target. Do not scale a failed visual/performance gate to all titles.
