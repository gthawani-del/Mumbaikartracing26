# Santa Mech P0 Controls

> **For agentic workers:** Use superpowers:systematic-debugging, superpowers:test-driven-development, superpowers:executing-plans, superpowers:verification-before-completion.

**Goal:** Movement relative to chase camera; feet/legs follow travel; independent upper-body and weapon 15m visible-enemy lock; target ring and offscreen arrows; independent multitouch move+fire.

**Branch:** fix/santa-mech-p0-controls-2026-12-25 based on fix/santa-mech-p0-scale-2026-12-25.

**Constraints:** No Blender, new assets, changes to enemy AI/health/damage, no P1/P2, no main merge. Preserve P0 camera and P0 scale. Acceptance: actual 390x844 mobile viewport 60s screen recording and PASS/FAIL per check; distinguish real time from simulation time.

**Root causes:** world-coordinate joystick mapping; aim takes nearest opponent at 25m; world root rotates entire model even while walking; no screen-space target indicators. Touch event design already supports separate pointers, must test under real simultaneous touches.

**Tasks:**
- [ ] RED tests: camera-relative movement; 15m nearest LOS target; split leg/torso orientation; scene target ring; held move+fire.
- [ ] GREEN: convert input using camera forward/right in Santa game adapter; preserve deterministic world-coordinate sim interface.
- [ ] GREEN: re-use LOS nearest with range 15; expose targetId, moveHeading in simulation snapshots.
- [ ] GREEN: split upper/legs visual controls in existing character meshes; GLB pivots preserved with conservative compatibility.
- [ ] GREEN: scene target ring, HTML offscreen arrows with zero pointer capture.
- [ ] Browser QA: real two-touch hold, score/movement, aim, 60s 390x844 recording and screenshot review.
- [ ] Stop at P0 Controls; no approval escalation to P1.
