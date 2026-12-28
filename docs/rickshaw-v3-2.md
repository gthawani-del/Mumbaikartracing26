# Rickshaw V3.2 CPU race checks

## Runtime changes

The chase renderer reuses projected coordinates, the road texture transform and the draw list between frames. The pool grows to the largest scene drawn and resets its cursor each frame. The canvas skips work while its context is lost and resets the resolution sampler on restoration. A renderer process crash cannot be recovered by that handler. The route, sprites, 48 folding poses, controls, simulation and V3.1 adaptive resolution thresholds remain unchanged.

## Measurement

The three-lap benchmark uses Chromium with GPU acceleration disabled. It accelerates straight ahead and selects every switch gate, with three changes in each direction. Portrait uses touch emulation. There is no virtual clock in these runs. Canvas draw counts measure game rendering, not physical display scanout. The recording is silent.

The mean uses elapsed wall time. The minimum counts draws in one-second windows starting at each sampled frame, including windows that span two ordinary one-second buckets. Short windows and switch means can slightly exceed the nominal 30 Hz cap due to sampling boundaries. The longest gap is a separate indicator of a visible hitch. The check script requires a mean of 25 to 30, a rolling minimum of 25 and six switches averaging at least 25 each. A crash or missing run also prevents a complete pass.

## Reproduction

Install the repository packages and Python Playwright with Chromium. Set CHROME to a browser executable if necessary. Use FFmpeg for sheet verification and PyAV for timestamped video encoding. Run each browser test separately on an otherwise idle host.

```sh
npm test
npm run build
node scripts/check-atlas.mjs
python scripts/bench-rickshaw.py 960 540 > runs.jsonl
python scripts/bench-rickshaw.py 540 960 >> runs.jsonl
VIDEO=wide.webm python scripts/bench-rickshaw.py 960 540 >> runs.jsonl
VIDEO=tall.webm python scripts/bench-rickshaw.py 540 960 >> runs.jsonl
python scripts/check-rickshaw-runs.py runs.jsonl
```

For timestamped browser frames use a new directory per run. Encoding happens after Chromium exits. The two raster threads are a test launch option, not a game dependency.

```sh
RASTER_THREADS=2 CAPTURE=frames-wide python scripts/bench-rickshaw.py 960 540
python scripts/rickshaw_capture.py frames-wide wide.mp4
RASTER_THREADS=2 CAPTURE=frames-tall python scripts/bench-rickshaw.py 540 960
python scripts/rickshaw_capture.py frames-tall tall.mp4
```

## Visual and playback validation

The standalone builds for V3.1 and V3.2 were compared using a seeded random number stream and a controlled browser clock. The game canvas matched exactly in six poses per orientation (approach, transformation and bike). This visual comparison was separate from the real-time races.

The delivered silent recordings are the smoother capture in each orientation by minimum draw count. Landscape uses the 25 FPS Playwright recorder at 960 × 540. Portrait uses 540 × 960 compositor frames with original variable timestamps. Both end with the race results. No clock substitution or interpolation was used for either recording. The capture frame rate and game draw rate are separate. Adaptive resolution stayed at its original maximum in both selected races. The shared host and browser scheduling can vary considerably between runs. No physical phone was tested.

The first group used Playwright's default raster thread configuration and waited for the flag via browser polling. The second group requested two raster threads and observed the finish label directly. Recording tools also changed. The results cannot isolate a causal effect from any single change. The last two tests use RASTER_THREADS=2 with neither VIDEO nor CAPTURE set.

## Results

[Run log with frame counts and switch timings](rickshaw-v3-2.jsonl)

| Width | Recorder | Raster threads | Mean FPS | Rolling minimum | Longest gap (ms) | Slowest switch mean |
|---:|---|---|---:|---:|---:|---:|
| 960 | Playwright | default | 29.9 | 28 | 101.3 | 29.59 |
| 540 | Playwright | default | 29.52 | 21 | 118.7 | 29.69 |
| 960 | none | default | 29.08 | 16 | 135.5 | 27.83 |
| 540 | none | default | 29.64 | 20 | 188.4 | 29.69 |
| 540 | CDP | 2 | 29.46 | 25 | 151.8 | 29.07 |
| 960 | CDP | 2 | 28.45 | 12 | 180.2 | 26.08 |
| 960 | none | 2 | 29.64 | 22 | 156.9 | 29.7 |
| 540 | none | 2 | 29.74 | 25 | 174.6 | 29.65 |

The 25 FPS minimum did not hold across all runs. No browser crash occurred in this series. This does not establish that the intermittent V3.1 crash is fixed.
