# Marine Drive V3.1 CPU stability

## Reproduction

The V3 desktop page crashed after the last reading at 85.5 seconds. A second browser was starting at that point. The failure could involve host contention. There was no JavaScript exception identifying a root cause. Run performance checks one browser at a time.

## Changes

- Load and compact one sheet at a time before the start. Copy each tile at native resolution, retain a transparent interpolation margin, release the decoder bitmap and reuse seven packed surfaces. All 48 folding poses share one surface.
- The seven sheets use 44,786,560 bytes of RGBA pixel data compared with 73,138,176 before packing. This excludes browser overhead, temporary decode buffers and procedural scenery. It measures sprite storage, not process memory.
- Use CPU canvas backing stores, skip fully clipped road strips and avoid reallocating unchanged canvas dimensions. Preserve the existing adaptive resolution range, transition resolution lock, scenery, animation duration and artwork.
- Keep a 30 Hz deadline through brief delays. Stop drawing when hidden, reset timing on return and limit physics catch-up to 250 ms to avoid replaying a long stall.

## Verification

Run from the repository root with Node, FFmpeg, Python Playwright and Chromium. Set CHROME to override the Playwright executable. The game itself needs none of these testing tools at runtime.

```sh
npm test
npm run build
node scripts/check-atlas.mjs
python scripts/bench-rickshaw.py 960 540
python scripts/bench-rickshaw.py 540 960
```

The benchmark drives straight with automatic gate selection, through the chequered flag. It checks all six transformations. The portrait viewport emulates touch. The test counts canvas draws using wall time, with no video recorder and no clock overrides. The callbacks array counts available animation callbacks each second. The seconds array counts game draws in complete one-second windows. Switch rates span the first folding draw to the next normal vehicle draw. Window boundaries can include an extra frame. These metrics do not measure display scanout. Physical phones still require testing.

The accompanying short videos step Chromium at 40 ms per frame and render the game audio offline. The real-time recording uses the normal browser clock with no sound. Neither video encoding rate is a benchmark.

## Measured results

Both final unrecorded runs completed all three laps in CPU-only headless Chromium. See [raw measurements](rickshaw-v3-1.jsonl). Retain these numbers as observations on a shared host, not guarantees. The strict target remains open.

| Viewport | Race mean FPS | Slowest second | Seconds under 25 | Slowest switch mean |
|---|---:|---:|---:|---:|
| 960 × 540 | 28.82 | 19 | 5 of 87 | 27.69 |
| 540 × 960 | 28.73 | 19 | 6 of 87 | 23.12 |

The lowest browser callback counts were 21 and 19 respectively. Animation callbacks include time spent doing game work. These numbers alone cannot isolate the cause of stalls. Eleven of twelve switch averages reached 25 FPS. The last portrait switch missed. The first 960 × 540 real-time video capture crashed around 81 seconds, so the recording case is still a stability risk.

The complete live retry used the same standalone build at a 960 × 540 viewport, with an 800 × 450 recorder, single-process Chromium, GPU disabled and two raster threads. It reached the podium. These launch options are diagnostic only. The two short stepped clips were captured before the final missed-refresh adjustment, which does not change poses at 40 ms steps.
