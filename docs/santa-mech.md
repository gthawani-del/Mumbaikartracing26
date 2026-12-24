# Santa Mech: Workshop Defence

Status: **playable feature-branch prototype**. Production release, physical-phone QA, visual fidelity and benchmarks remain gated.

## Architecture
- \`arcade/robot-combat/simulation.js\`: deterministic, renderer-free combat logic with configurable health, enemies, arena collisions, scoring, projectiles, snow pulse, dash, cooldowns and 60-second outcome.
- \`arcade/robot-combat/config.js\`: the first game configuration. Swap it for other robots and arenas without changing the simulation module.
- \`arcade/robot-combat/characters.js\`: procedural Three.js character prototype implementing a replaceable visual contract. The approved Santa character remains a **visual target**. This is not an authored/skinned Blender model and has no exported rig.
- \`arcade/robot-combat/workshop.js\`: independent workshop level geometry, lighting and obstacles.
- \`arcade/games/santa-mech.js\`: adapter to existing Arcade runtime, visuals and HUD.
- \`tests/arcade-santa-mech.test.js\`: deterministic gameplay + scene integration checks.

## Controls
Touch: thumbpad to move/strafe, hold Gatling to shoot, Dash and Snow pulse buttons. Desktop: WASD/arrow keys, Space to fire, Shift to dash, B to use snow pulse. Automatic nearest-target aim assistance. Third-person chase camera.

## Release gates
1. Run \`npm ci && npm test && npm run build\`; confirm all existing 20 game routes remain intact.
2. Browser QA: launch at \`/arcade/play.html?game=santa-mech&qa\`; start, move, fire, snow pulse, win/lose, retry, pause, audio/mute, page visibility, resize and WebGL recovery.
3. Record FPS frame-time p50/p95, draw calls, triangles, first-input latency and memory on a specified low-spec physical Android/iPhone and desktop.
4. Replace procedural body with approved 2.4 m A-pose Blender GLB, validated humanoid rig, clip library, socket names, accurate face/beard and mobile LODs; repeat gameplay QA.
5. Explicit approval before merging/deploying to production.

Performance target 25–30 FPS is unmeasured. No new dependencies, paid APIs or 3D-generation credits are required for the prototype.

## Blender 5.3.1 production
- `scripts/santa-mech/build_character.py`: CPU-only Blender scene with metal/skin/ceramic materials, articulated rigid pivots and Cycles area lighting.
- `public/assets/santa-mech/santa-mech.glb`: exported Blender character (1,082,940 bytes), loaded asynchronously by the game with fallback.
- `public/assets/santa-mech/santa-mech-source.blend`: editable asset source.
- `public/arcade-covers/santa-mech.webp`: real Blender Cycles-rendered preview, not an AI picture.
- Current character **fails photoreal fidelity gate**: it reads like a high-quality stylised toy. Proper organic facial sculpt, hair cards, skin textures, and a skinned rig remain.
- Runtime uses a tiled metallic floor roughness/bump texture, warm/cool light balance, soft ground shadows, optional desktop sun shadows, glass HUD, and accessible CSS-only action glow. No React/Tailwind added.


## CC0 material source decisions (2026-12-24)
- **Offline HDRI:** [Poly Haven — Industrial Workshop Foundry](https://polyhaven.com/a/industrial_workshop_foundry), 1K HDR, CC0. Downloaded by GitHub Actions with the publisher's supplied MD5 hash; used only by the Blender Cycles preview. Do **not** load the source HDRI in the browser.
- **Environment texture shortlist:** [ambientCG — Painted Metal 010](https://ambientcg.com/view?id=PaintedMetal010) for aged painted metal; Poly Haven and ambientCG CC0 for steel, concrete, rubber, workshop floors, roughness and normal maps. Download licensed assets once at build time, record source URL and checksum, bake lower-resolution game texture atlases, do not use any live remote texture URL at game runtime.
- **Human face:** CharMorph is a potential artist-side tool for human face topology, skin settings and Rigify, *not yet integrated*. Review exact character data license: code GPL-3.0; some bundled MB-Lab assets AGPL-3.0. Test Blender 5.3.1 compatibility in isolation before importing any models into distributable assets.
- **Avoid paid plugins:** Polydex on Linux is not listed as supported, the official Poly Haven asset-browser plugin is paid. BlenderKit/Blendkit free assets may have different licenses; prefer direct CC0 sources.
- **Visual caveat:** Photographic HDRI and PBR textures improve material response, but they do **not** turn a geometric Santa prototype into a photoreal organic face. Character topology, hair, beard and facial rig remain separate quality gates.

## Effects pipeline (VFX V1)
- `arcade/robot-combat/effects.js`: reusable display-only effects. Damage, cooldowns and AI remain in deterministic simulation.
- Fixed-cap particle pools for Gatling muzzle flash, projectile tracers, hits and destruction sparks, shockwaves, snow pulse crystals, frozen enemy markers, dash exhaust and background workshop steam.
- Projectiles and frozen markers use instancing; particle points reuse dynamic typed arrays; touch quality disables muzzle point light.
- The UI remains vanilla JS/CSS. No new React or shadcn dependency, no paid APIs.
- GitHub test/build verifies module contracts. Actual screenshot QA and physical mobile FPS remain separate gates.
