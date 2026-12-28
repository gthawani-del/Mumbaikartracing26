# Rickshaw Realism V1

Open /marine-drive.html?race=1 for CPU mode. Append &webgl for the original 3D renderer. The race simulation, controls, collision rules and chase camera are shared.

The canvas renderer projects the circuit from the same spline with 288 samples. It draws a procedural coastal panorama, asphalt, kerbs, seawall and roadside objects. Five WebP sheets in public/assets are pre-rendered from the existing GLBs. Each tile is 256 pixels square. The auto has 72 views in 9 columns, bus and taxi have 16 in 4, building has 8 in 4 and palm has 4 in 2. The rear view comes first and yaw increases by one revolution per sheet. Lighting is baked. Angle changes can step, especially for nearby scenery. This path has no dynamic reflections or articulated wheels.

The renderer targets 30 draws per second and adapts resolution in 10% steps. The HUD stays at native resolution. No external runtime services are needed.

## Validation

Run npm ci, npm test and npm run build. Chromium headless with GPU disabled completed three laps under continuous acceleration in 1 min 27.3 s. A test wrapper counted full-canvas background fills on the game canvas in three-second windows. At 960 by 540 the mean across 29 windows was 29.4 FPS. Portrait at 540 by 960 averaged 28.8 across five windows with touch emulation. These measurements are specific to this host. Offline video capture used 40 ms simulation steps independently of the live runs.

Before release on hardware, check a physical phone, particularly view switching on bends, steering during drift, traffic collisions and thermal throttling.
