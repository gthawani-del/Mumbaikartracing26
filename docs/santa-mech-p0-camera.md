# Santa Mech P0 Camera: root cause and gate

Scope: Camera only. No Blender, no new assets, no P0 Scale/Controls/P1/P2.
Baseline user recording: 19.7 seconds, 512x1108, dark slab blocks view on spawn and during movement.
Root cause: config player z=13, desired camera z=hero.z+9.7 => 22.7, beyond south perimeter wall z=22. Existing camera lerp has no collision/clamp and prior roof-beam test ignores walls.
Fix: spherecast chest to requested camera each fixed update; first solid hit minus 0.3m, fast in slow out, inner bounds clamp, short-range raise/fade blockers, centre spawn face nearest active enemy.
Acceptance: 60 seconds of 390x844 portrait traversal along all four walls and corners; no upper-body occlusion >0.2s. Report PASS/FAIL with actual video.
Delivery: recorded viewport is simulated mobile browser, not a physical phone. No production merge. Stop after this phase.

## Additional P0 root cause from real 60-second recording
The centre spawned inside a workbench's collision radius: workbench centre (0,-2), radius 1.7, Santa radius 0.88. On every forward step, the resolver pushed Santa back to z=0.58. The 60s test recorded 0/4 corners reached. The existing workbench and its collider are now relocated to (6,-2) together; no 3D asset was changed. A red regression for forward movement was observed before this fix.
