# Arcade Realism V2 Implementation Plan
> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax.
**Goal:** Evidence-backed reusable rendering and control improvements plus five family slices.
**Architecture:** Keep simulation contract createGame(ctx,spec), scene/camera; asset-only edits. Central rendering setup and controls inventory. Capture actual WebGL before/after; user review before release.
**Tech Stack:** Three.js, WebGL2, JS, Vite, Playwright/Chromium SwiftShader, FFmpeg.
**Spec:** docs/superpowers/specs/2026-12-23-arcade-realism-v2-design.md
## Global Constraints
No paid API; no new runtime dependency; gameplay physics/scoring preserved; original visuals; no production deployment without review.
## Review Focus
Cold load, material ownership/disposal, touch-cancel and rapid presses, multi-touch throttle/steer, mobile HUD overlap, restart, performance regressions.
## Tasks
- [x] Verify clean baseline test and build; freeze baseline build.
- [x] Capture baseline browser recordings and measured CPU/frames with replay.
- [x] Test-first shared renderer & controls (throttle, settings, reset, frame budget).
- [x] Independent family visual upgrades, maintain physics tests.
- [x] Build, compare same scenes/camera/sim time, mobile controls, regression, review and capture final candidate.
- [ ] Save MP4 + CPU JSON + source/evidence, report limitations and approval gate.
