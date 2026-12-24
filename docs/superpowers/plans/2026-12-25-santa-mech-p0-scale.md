# Santa Mech P0 Scale Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans and superpowers:test-driven-development. Keep the P0 Camera base branch unchanged; no production merge.

**Goal:** Santa occupies 32–42% of portrait gameplay height in open play (38–40% aim), with sufficient view ahead. Move the camera back toward 20–25% when three or more enemies are nearby. Shrink workbenches and their collision radii, with no Santa or enemy mesh scaling.

**Architecture:** Extend existing camera's chase offset and FOV, using projected head-to-foot bounds as a measured screen occupancy estimate. The chase collision cast and arena clamp remain authoritative. Workbenches are existing meshes, rescaled in code with colliders updated to match. Keep combat/controls/HUD/Blender untouched.

**Tech Stack:** Vanilla JS, Three.js, GitHub Actions, headless Chromium/Playwright and FFmpeg CPU.

**Spec:** User's Santa Mech P0 SCALE instructions in this conversation; prior P0 CAMERA draft PR #3.

## Constraints
- No Blender, model scale adjustments, new/remodelled assets, P1/P2 work, or changes to combat mechanics.
- Maintain spherecast, hit distance −0.3m, immediate inward/slow outward camera, arena bounds and near-range fades.
- Scale workbench props and colliders in the same change.
- Capture 390×844 actual mobile-viewport 60s portrait MP4. Report separate wall-clock, uninterrupted simulation, and camera/scale gates. Never claim physical phone performance from Chromium.
- Stop after P0 Scale. P0 Camera remains unmerged.

## Tasks
- [ ] **RED:** Add tests for no character mesh scaling; 32–42% open play; 3+ enemy pullback; continuity of camera bounds; exact workbench collider/mesh correspondence. Observe expected failures in CI.
- [ ] **GREEN:** Adjust the camera's nominal chase distance/FOV with smoothed crowded-combat mode, feet and target visibility, without overriding spherecast safety. Ensure responsive portrait framing and camera resize retain the chosen FOV.
- [ ] **GREEN:** Rescale the current workbench groups to shin/knee height and change obstacle radii to cover their new footprint; verify collider and scene in sync.
- [ ] **BROWSER EVIDENCE:** Record an uninterrupted 60s portrait gameplay attempt at 390×844 and collect quantitative viewport occupation, frame projections, visibility, obstacle/corner traversals and enemy at 10m. Inspect sampled frames and report PASS/FAIL, including failed checks.
- [ ] **GATE:** 128+ automated tests and build green, browser evidence downloadable, no production merge or progression into P0 Controls/P1/P2.

## Risks / review focus
- The baseline camera's fixed look-ahead and one-point visibility metric can report false positives on phone.
- A smaller camera boom risks face closeups by walls; preserve orbit/occlusion safety.
- The GLB and procedural fallback may have different bounding heights; do not scale either.
- Enemy crowd triggers must count nearby active living enemies only.
- Wall-clock video duration and game simulation time are not interchangeable in CPU software rendering.
