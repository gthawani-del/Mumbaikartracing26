# Periapsis • Stage 1

Open index.html in a WebGL 2 browser. Drag to change the viewing angle.
Space freezes or resumes movement. D toggles diagnostics. Use landscape.

## Build

With Node and Terser 5 (with minify_sync) available, run
`node build.cjs` in this directory. The output is a self-contained
Periapsis.html. Serve as text/html with Brotli or gzip negotiation.
No network requests, assets or application dependencies are needed at runtime.

## Rendering

The fullscreen shader bakes a fixed distant view into a 2400 × 1440 RGBA8
texture (13,824,000 bytes before driver overhead). Hash noise creates cloud
layers, terrain, stars, ring bands and nebulae. The planet is a shaded
hemisphere in the sky pass. It cannot be flown around. Seed 761 drives
the mesh details. Cross sections generate the hull and engine assemblies.
Each frame pans the sky, draws the batched hull with changing directional
light, then adds the engine glow. Camera angles are relative to the craft.
There is no free flight or physical simulation. The glow is screen aligned
and does not handle occlusion at all angles.

## Measurements

| Payload | Bytes |
|---|---:|
| Standalone source | 10512 |
| Minified standalone HTML | 8962 |
| gzip level 9 | 4343 |
| Brotli default Node settings | 3870 |

Single cold response body, excluding transport headers. No deployed network
transfer was measured. Budget for this experiment was 20 KB compressed
within the eventual 200 KB total. Browser and QA tools are build/test only.

Headless Chromium 133.0.6943.0 on Linux with SwiftShader, 1280 × 720,
production HTML opened locally. After startup and screenshot, measured
100 consecutive requestAnimationFrame intervals using callback timestamps.
11.13 FPS mean throughput (89.8 ms per frame), gl.getError() returned 0.
This includes browser scheduling. No hardware GPU or mobile measurements.
The browser reported a rounded 10 MB JS heap reading which is too coarse
to quantify application memory. Total resident and GPU memory unknown.

Next decision: validate startup cost and sustained frame rate on hardware,
then prototype the cockpit with a direction-based sky and adaptive resolution.
