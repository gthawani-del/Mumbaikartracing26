# Urban Downhill Implementation Plan
> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax.
**Goal:** Playable scanned 30m downhill time trial accessible from the existing lobby.
**Architecture:** Separate Vite entry, untouched scan physics and profile, tested input adapter, optimized asset. Direct lobby anchor, no eager scan load.
**Tech Stack:** Existing JS, Vite, Three.js; Node tests, CPU Chromium.
**Spec:** docs/superpowers/specs/2026-12-22-urban-downhill-design.md
## Global constraints
No new runtime dependencies, paid API, changes to the existing racing engines, or main push. Exact approved bike.js, constants.js, course.js and profile.json. 
## Review focus
- Desktop keyboard blur/reset and arrows; multi-touch release and cancellation; portrait/landscape layout; direct entry and back to lobby; existing race links still work; no scan network request in lobby.
## Task 1 — Integration and controls
- [x] Add tests for lobby entry and built route, input adapter (multiple pointer IDs, key aliases, cancel, reset), approved physics checksum and replay.
- [x] Observe RED; implement entry, direct anchor, input adapter and copy approved assets/solver; adapt UI and browser control bindings; run all Node tests.
- [x] Build full repo and confirm existing pages present; commit.
## Task 2 — Performance
- [x] Test optimized geometry budget (<=150k triangles target), same texture count, unchanged physics and same course outcome; measure original scan renderer at fixed 640x360 on CPU.
- [x] Simplify offline with UV-aware mesh simplifier; preserve texture maps, compare screenshots. Reuse one Three version; reduce expensive performance-tier work; rerun tests and comparative CPU benchmark.
- [x] Verify built preview keyboard/touch tests, no errors, direct links and landscape/portrait UI; save evidence and commit.
## Acceptance
All existing tests and new tests pass, repo build succeeds, actual playable preview with CPU benchmark and clearly stated limitations. No merge or remote public release before approval.

## Review and verification
- 57 Node tests pass (44 original, 13 new). 23 browser checks pass; two focused Enter/resume regression checks RED→GREEN. Full Vite build passes. Independently reviewed; control, resolution and full-license findings addressed.
- Three CPU SwiftShader runs, 640×360 viewport, Performance mode: baseline 13.07 FPS, final 30.46 FPS. 102,531 triangles vs 427,528. 3 embedded texture SHA-256 digests unchanged. A 55,554-triangle variant was slower (20.16 FPS); retained 102k.
- Decision: private preview on local development branch; no remote push before rights clearance/user review. Real-device performance and public artwork rights are not verified. Deferred: explicit retry UI for WebGL/asset load failure; broader device/browser coverage.
