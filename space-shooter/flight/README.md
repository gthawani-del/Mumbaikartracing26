# Periapsis • Stage 2 flight study

Open index.html locally in a landscape WebGL 2 browser. The parent directory
retains the exterior Stage 1 study. No routing or dependencies are shared
with the racing project. For a minified copy run node build.cjs with Terser
5 (minify_sync) installed. Serve Flight.html as text/html with Brotli or gzip.

## Controls

- W/S pitch, A/D yaw, Q/E roll. Drag from the canopy to steer.
- Up/down arrows adjust throttle. Hold Shift to boost.
- Touch the bottom left brake/accelerate zones, bottom middle roll arrows
  or bottom right boost. Use a second finger to steer.
- Space pauses. R resets. Backtick toggles diagnostics.

## Architecture and scope

The GPU bakes separate noise textures for sky and surface on load. The
fragment shader intersects camera rays with a sphere and ring plane.
An orthonormal orientation basis links the eye, asteroid mesh and radar.
A seeded midpoint subdivision generator batches rock triangles. Extruded
cockpit ribs render in camera space. Canvas 2D composites a cached panel
with live needles, throttle, heading, bank and a forward-up proximity scan.
Amber dots indicate larger rocks. Resolution adapts in 15% steps between
55% and 100% while instruments stay at display resolution up to 1080p.

The demo resets when the pilot reaches the planet safety radius or travels
1100 units from the start. Pitch is limited near vertical. Rocks are visual
only. No collision response, weapons, audio, AI or missions. The world is
finite. Side switches are decorative. Wide displays stretch the panel.
Startup texture generation and software rendering need profiling on devices.

## QA

Source 19247 bytes, minified HTML 16912, gzip -9 7554, Brotli 6717.
These are single-file body sizes from Node zlib, excluding HTTP headers.
No external runtime files. Recording and screenshots are review media.

Headless Linux Chromium 133.0.6943.0 SwiftShader at 1280 x 720. First
100 requestAnimationFrame intervals after navigation averaged 8.49 FPS
through adaptive widths 1280, 1088, 896 and 704. A subsequent overlay
sample at 704 x 396 showed 15.5 FPS. No GL error at sample end.
JS heap sample 5596801 bytes excluding graphics and native allocations.
Three GL draws plus the Canvas overlay per frame after startup.
Automated source tests exercised yaw, pitch, bank, throttle increase,
boost, pause, reset, emulated touch steering and blur cleanup. Physical
Android, iOS Safari and hardware GPU performance remain unverified.

Capture used 144 browser-rendered frames with simulated key presses at
fixed 1/24 s intervals. Playback timing is independent of live performance.
