# Periapsis • Relay Nine

Stage 3 standalone combat scenario. The earlier exterior and flight previews
remain separate. Open index.html locally in a landscape WebGL 2 browser.
No runtime network access, dependencies or external media are needed.
Run node build.cjs with Terser 5 providing minify_sync to produce Relay-Nine.html.
For HTTP hosting serve the HTML with Brotli or gzip negotiation.

Destroy two, then three, then four raiders. Their armor, fire rate and
bolt velocity increase. Track aligns the nose and cyan brackets indicate
a firing solution. Release fire between bursts to recover power. Boost
draws from the same reserve. Moving across the incoming bolt trajectory
helps evade it. Blue salvage within 65 m is pulled toward you, restoring
9 shield and 15 power and earning 50 points. Hits earn 10, kills 100 times
the wave number. Hull damage persists. After 3 waves restart for a new score.

| Action | Keyboard / mouse | Touch |
|---|---|---|
| Launch or replay | Enter or click | Tap |
| Turn | WASD or drag | Drag canopy |
| Roll | Q/E | Bottom center arrows |
| Throttle | Up/down | Brake or accel |
| Boost | Shift | Lower right boost |
| Change target | X | Next |
| Track | Hold T | Hold Track |
| Fire | Space, F or right mouse | Hold Fire |
| Pause | P or Escape | Pause, tap to resume |
| Mute | M | Mute |
| Restart | R | Tap after mission ends |
| Diagnostics | Backtick | Keyboard only |

## Implementation and limits

The game is contained in index.html. WebGL draws the backdrop, rock mesh,
cockpit ribs and procedural fleet. Canvas draws the live instruments, target
markers, particles and tracers. The simulation substeps at up to 1/90 s.
This build has one
elimination objective across three waves. Fighters are 3D meshes facing the
camera with bank animation. The relay is scenery. Asteroids damage the
pilot via bounding spheres but don't occlude shots. Targeting uses an
assisted cone and hostile shots use moving point projectiles. Sector limits
return the pilot to the start with damage. No progression persists.

## Regression checks

With Python Playwright and Chromium available run python checks.py.
Optionally set CHROMIUM to the executable. Tests use software rendering
and a controlled simulation clock. Chromium tests covered continuous-fire
defeat, burst-fire victory, idle defeat, restart, pause, GL error status,
two simultaneous touch inputs and focus loss. The burst test drove the
input state using charge and lock telemetry. Its score was 3120 with
28.09 hull remaining. This is a scripted scenario, not human playtesting.

Source 39464 bytes, minified standalone 32448, gzip 14057, Brotli 12482.
Compressed body sizes exclude HTTP headers. Video and screenshots are
review media only. Physical mobile and desktop GPU validation pending.

Live production HTML in headless Chromium 133.0.6943.0 / SwiftShader,
1280 x 720 viewport, tracking and continuous fire. 100 animation frame
intervals averaged 2.95 FPS as the WebGL buffer scaled from 1280 to 704
pixels wide. A later 704 x 396 sample showed 4 FPS and six GL draws.
GL error code 0. Sampled JS heap 2720104 bytes excludes native and GPU
allocations. This falls short of the frame rate targets in this sandbox.
Profiling is needed before release. The gameplay clip uses a separate
fixed simulation clock and offline rendering of the game's audio.
