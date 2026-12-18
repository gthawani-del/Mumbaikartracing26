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

## Stage 2.1 visual pass

Cable bundles, clamps, switch stems and fasteners are drawn once on the
fascia. Highlights on curved dial covers and reflected instruments are
Canvas approximations. They respond to the projected sun and steering.
The canopy shader adds fine surface grain and edge highlights. Vibration
increases with boost. Rocks combine radial normals with triangle normals
and use correlated surface displacement and noise for weathered relief.

## Local benchmark

In landscape press B or tap the top center annunciator strip with the
overlay hidden. This resets flight and runs at full internal scale (up to
1920 x 1080) for ten seconds. Leave the controls idle and the tab active.
The overlay reports renderer when available, frame intervals and mean
FPS. The ongoing live reading resumes adaptive resolution after the test.
Results stay local. Use backtick or tap the strip to hide the overlay.

## QA

Source 25589 bytes, minified HTML 21781, gzip -9 9539, Brotli 8469.
These are single-file body sizes from Node zlib, excluding HTTP headers.
No external runtime files. Recording and screenshots are review media.

Automated source tests exercised yaw, pitch, bank, throttle increase,
boost, pause, reset, emulated touch steering and blur cleanup. Physical
Android, iOS Safari and hardware GPU performance remain unverified.

Capture used 192 browser-rendered frames with simulated key presses at
fixed 1/24 s intervals. Playback timing is independent of live performance.

Chromium 133.0.6943.0 headless Linux selected ANGLE Vulkan SwiftShader
automatically. Full-scale 1280 × 720 benchmark averaged 9.7 FPS across
97 animation frame intervals. No GL error at sample end. JS heap reading
8525957 bytes excludes graphics and native memory. The previous adaptive
run is not directly comparable to this fixed-resolution test.
