# Mumbai Kart Racing 26

A browser arcade racer on a Marine Drive circuit. Three laps, six auto-rickshaws, keyboard and touch controls, drift-to-charge boost, lap timing, local best time, pause/restart, minimap and synthesized engine audio.

## Run

Requires Node.js 22.12+.

```sh
npm ci
npm run dev
npm test
npm run build
```

Deploy as a Vite static project: build command `npm run build`, output directory `dist`. No API keys, backend, paid generation or external model downloads are needed at runtime. All GLBs are in `public/assets`.

## Controls

- W / Up: accelerate; S / Down: brake.
- A / D or Left / Right: move across the road.
- Space + steer: drift and recharge boost.
- Shift: boost. Escape: pause/resume.
- Touch: automatic acceleration, on-screen steering, brake, drift and boost.
- Buses and taxis are on-road traffic. Contact decelerates the auto smoothly and holds it until you steer around; rival contact keeps vehicles separated and reduces speed smoothly.

This is assisted arcade steering: the kart follows the circuit heading, while the player controls lateral placement and speed. It is not a free-steering driving simulator.

## Asset provenance

Environment: Higgsfield 3D Jutsu project `892dd658-f8d6-42ae-ad0d-13d8af6abcc7`, revision 2. The driving spline is recovered from its 144 centerline markers, matching the exported 16-metre road.

Meshy remesh tasks:

| File | Task | Triangles |
| --- | --- | ---: |
| auto.glb | 01a0df76-17d2-77c4-a363-ff784fc9ed28 | 14,894 |
| bus.glb | 01a0df76-21f3-728d-8590-3e0808eae538 | 18,380 |
| taxi.glb | 01a0df76-2b7a-772b-905d-0e55ce795d0a | 10,134 |
| building.glb | 01a0df76-19d4-7680-9f31-8feebd7ebc9b | 10,834 |
| palm.glb | 01a0df78-ee40-72a2-a0e0-0e06240ee973 | 1,777 |

Existing paid jobs were recovered, with no regeneration. Each remesh task reports 5 credits. Embedded textures are reduced to a maximum 1024 pixels with the included `scripts/optimize-textures.py` (requires Pillow), without changing geometry or UVs. Models share geometry and textures between instances.

## Verification and current limits

Production build and 11 Node simulation tests pass. They cover lap completion and finish order, braking, steering response and road limits, drift and boost, frame-time spikes, rival collisions, on-road traffic impacts and avoidance, and boost input rules. Race controls are keyboard-based on desktop and use touch buttons with automatic acceleration on touchscreens.

The circuit now uses a dusk palette, smaller roadside buildings, a lower chase camera, warm promenade lights, differentiated autos, procedural drivers, rotating procedural wheels, tuned asphalt, and filtered engine audio. The base auto remains a single Meshy mesh, so the added wheels and drivers are visual attachments rather than a full vehicle rig.

Browser smoke QA passed in Chromium with software WebGL: circuit and assets load, desktop and touchscreen acceleration work, pause/resume works, and no JavaScript errors were reported. Physical iPhone behavior and the latest Vercel deployment have not been verified. There is no multiplayer or server leaderboard.

## Arcade 3D collection

Open `/arcade/` for 20 game routes: 17 original procedural arcade prototypes and three existing racing experiences, plus two preserved local ports. Shared controls, scoring, audio and responsive browser runtime are in `arcade/`. See [arcade release evidence](docs/arcade-release.md) and [port audit](docs/arcade-port-audit.md).

### Arcade rendering candidate V2

The 17 shared-runtime games have a reusable original rendering and touch-control inventory. The detailed visual slices are Apex Formula, Afterburn, Storm Runner, Iron District and Tenpin Studio; other procedural games inherit the shared renderer and controls. Existing native racing routes and standalone ports are unchanged.

- Balanced: physically based materials, reflected procedural sky, full-detail hero geometry.
- Performance: reduced internal pixel ratio and selected geometry detail; software WebGL automatically selects this tier. It deliberately trades quality for responsiveness.
- Pause settings: handedness and analog sensitivity are persisted; changing graphics tier restarts the game.
- The new throttle can be held simultaneously with steering or boost; pointer release/cancel/focus loss clears held input.

No external assets or paid rendering services are required. This is realism-oriented game art, not a claim of photographic-quality reconstruction.

CPU-only browser QA uses Chromium with ANGLE/SwiftShader and a separate, optional Playwright/FFmpeg harness at `scripts/arcade-render-benchmark.cjs`. Store static Vite builds under `QA_ROOT/baseline` and `QA_ROOT/final`, make Playwright available on Node's resolution path, set `CHROMIUM_EXECUTABLE`, then run `QA_ROOT=/path/to/qa node scripts/arcade-render-benchmark.cjs final bench`. The same harness supports `video`, `mobile`, and `smoke`; optionally set `GAMES`, `PORTRAIT=1`, or `QUALITY=balanced`. Videos are recordings of actual browser display frames, not pre-rendered cinematics. Software-rendered CPU measurements do not predict handset GPU performance.
