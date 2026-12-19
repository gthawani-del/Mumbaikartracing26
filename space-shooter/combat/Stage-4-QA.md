# Relay Nine · Stage 4 QA

## Scope

This pass covers the combat scenario in space-shooter/combat on
dev/space-shooter-stage1. The Stage 3 baseline came from the same branch
before these changes. The separate flight study, exterior preview, and
racing application were left alone.

## Test method

Both HTML files were built using Node and Terser 5.51.4. The browser ran
locally with no network dependency. A headless Chromium 133.0.6943.0
process used ANGLE SwiftShader, a software renderer. The viewport was
1280 × 720, the WebGL back buffer was 704 × 396 and the instrument
canvas was 1280 × 720 for every measured interval. No capture ran during
the performance tests.

The harness flushed startup work, waited for the resolution to settle,
restarted and held Track and Fire. Each run measured at least 15 seconds
and 50 browser animation frame intervals. FPS is intervals divided by
elapsed seconds. The pooled result weights both runs by elapsed time.
The 95th percentile frame time highlights stalls. It is a browser frame
interval, not a hardware GPU timing. These are repeated live input tests,
so the precise simulation state differs with frame cadence. They are
not equivalent to tests on a phone or desktop GPU.

## Results

| Build | Intervals | Seconds | FPS | Median ms | p95 ms | JS heap sample, MB |
|---|---:|---:|---:|---:|---:|---:|
| Stage 3 run 1 | 50 | 20.099 | 2.49 | 233.3 | 1616.7 | 3.05 |
| Stage 3 run 2 | 50 | 22.916 | 2.18 | 283.3 | 2266.6 | 2.94 |
| **Stage 3 pooled** | **100** | **43.015** | **2.32** | | | |
| Stage 4 run 1 | 98 | 15.133 | 6.48 | 133.3 | 316.7 | 14.34 |
| Stage 4 run 2 | 90 | 15.066 | 5.97 | 166.6 | 333.4 | 13.40 |
| **Stage 4 pooled** | **188** | **30.199** | **6.23** | | | |

Throughput increased 2.68×. Both builds fell below 30 and 60 FPS
in this environment. The original Stage 3 estimate of 2.95 FPS included
adaptive resolution changes. The current comparison uses the same warmed
resolution for both builds. No browser GL errors were observed at the end
of the four runs.

JS heap snapshots rose. They are point-in-time readings before a controlled
garbage collection and exclude native, compositor and GPU allocations.
Total memory and long-session stability remain unverified. The two RGBA8
procedural textures together require 27,262,976 bytes in Stage 3 and
13,107,200 bytes on the new compact path, calculated without mipmaps,
driver overhead, depth buffers or other textures. The full path retains
the original texture sizes.

## Download size

| Single-file body | Stage 3 rebuild | Stage 4 |
|---|---:|---:|
| Source | 39,464 B | 42,520 B |
| Minified | 32,439 B | 34,715 B |
| Gzip 9 | 14,050 B | 14,903 B |
| Brotli | 12,460 B | 13,139 B |

The build grew by 679 Brotli bytes. All runtime code and media generation
fit in the HTML. With Brotli negotiated, the cold body is 6.57% of the
200,000-byte ceiling. Network headers and TLS overhead were not measured.
The HTML works uncompressed. Review files and QA tooling are separate.

## Changes

The renderer caches visible asteroid indices and uploads only when the set
changes. Collision checks and radar share a local list. The cockpit uses
a cached sweep and simpler laser glow. The compact path reduces initial
texture work and limits instrument resolution. Paused and menu screens
stop redrawing when unchanged. Rotating to portrait pauses the mission.
A WebGL context reset returns to the launch screen and loses the current
mission. A normal focus change preserves the mission and pauses it.

## Regression matrix

| Check | Result |
|---|---|
| Continuous fire, idle play | Defeat in both scripted runs |
| Charge-aware bursts and tracking | Victory, wave 3, score 3120 and 28.09 hull |
| Tap restart | Wave 1, zero score, all three meters reset |
| Mouse drag, release, roll, accelerate, brake, boost | Passed in Chromium |
| Asteroid contact and salvage pickup | Passed isolated state tests |
| Two touch points | Track and fire simultaneously, 10 points on hit |
| Pause, focus loss | Paused and cleared held inputs |
| WebGL context loss | Restored to launch screen with no GL error |
| Touch launch, switch, mute, pause, diagnostics, portrait and back | Passed Chromium 133 and WebKit 26.5 on Linux, 844 × 390 CSS pixels at 2× device scale |
| Physical Android Chrome, iOS Safari, accelerated desktop GPU | No hardware exposed. No pass claimed |

In the opening test pose 57,024 of 101,568 rock vertices were submitted
and 150 of 650 asteroids were included in the local proximity query.
The mobile viewports are emulations. WebKit's generic renderer label on
Linux does not establish access to an Apple device. The functional test
harness drives the source build, including direct inputs and isolated
state checks. The live benchmark and recording used minified production HTML.

## Recording and release decision

Relay-Nine-Live.mp4 uses a 960 × 540 Chromium screencast and game audio.
It covers roughly 12 seconds. The encoder holds each captured frame
until the next browser timestamp at 30 output frames per second. No
motion interpolation or fixed-step simulation was used. Capture can
affect performance. The benchmark was separate.

Keep this build on the development branch until real-device tests verify
30 FPS on supported mid-range mobile devices and 60 FPS on capable
desktops. Test a complete mission on each, including a background and
restore cycle. Measure sustained frame times, JS and GPU memory and
thermal slowdown. Investigate the higher heap readings before release.
