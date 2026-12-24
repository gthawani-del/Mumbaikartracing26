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
