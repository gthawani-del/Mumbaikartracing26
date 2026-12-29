# Marine Drive V3.3 CPU trial

**Release gate failed.** The two eight-run attempts each finished two races. No completed race sustained the requested minimum. Keep this branch experimental.

## Changes

Keep up to three periods of timing debt after a short stall. Draw at most once per animation callback and discard old work after a pause longer than 250 ms. Use cached ImageBitmap snapshots for the skyline, street artwork and sprite sheets when supported. Cache the minimap path and remove a temporary vector from each lane calculation. No change to the race rules, camera, artwork, folding poses or adaptive resolution thresholds.

The pacing test with a simulated 100 ms interruption improved from 28 to 30 frames in the test second. Recovery can produce more than 30 draws in a later one-second window, up to 34 in the shared recordings. This does not repair a missed presentation. Do not infer smooth real-time playback from the simulation.

## Results

[Standard Chromium](rickshaw-v3-3-default.jsonl) and [single-process diagnostic](rickshaw-v3-3-single.jsonl) include every attempted case. The single-process flags are for diagnostics only. The shared machine was busy and test processes were restricted to logical CPUs 2 through 7 after high virtual CPU steal was observed. No GPU or paid API was used.

| Mode | Viewport | Capture | Average FPS | Lowest rolling FPS | Slowest switch average | Longest gap |
|---|---|---|---:|---:|---:|---:|
| Standard | 960 × 540 | Playwright | 29.38 | 15 | 29.81 | 323 ms |
| Standard | 540 × 960 | Playwright | 29.87 | 20 | 28.91 | 127 ms |
| Single process | 960 × 540 | Playwright | 17.89 | 4 | 6.87 | 394 ms |
| Single process | 540 × 960 | Off, two raster threads | 23.75 | 6 | 8.87 | 461 ms |

The six other standard cases reported browser target failures. One failed at page creation. The other six single-process cases ended in SIGKILL. The host out-of-memory kill counter increased during testing. This suggests resource pressure but cannot attribute the kills to a particular allocation. The poor results do not isolate game cost from host scheduling and recorder cost. Repeat on an isolated CPU host before deciding whether to adopt these changes.

Both delivered clips are real-time silent browser captures of the standard runs, recorded at 25 FPS. Measurements count game canvas draws independently of the recording frame rate. Each race covers three laps and activates all six switches with scripted acceleration. Touch input is emulated. There was no physical phone test.

## Checks

The production build, 143 automated tests and alpha margin verification passed. Six seeded game canvas comparisons per orientation matched the V3.2 build pixel for pixel, including the transformation. Only the visual comparison used controlled time.

Use the V3.2 benchmark instructions for both orientations. For each, run without recording and with VIDEO set under default raster settings. Repeat without recording and with CAPTURE set under RASTER_THREADS=2. Write a fresh JSONL file per suite. The optional SINGLE_PROCESS=1 diagnostic must be kept separate. Check the complete matrix with the following command.

```sh
python scripts/check-rickshaw-runs.py --eight runs.jsonl
```

The gate requires all eight cases, six transformations per race, a 25–30 FPS mean and a minimum of 25 in each rolling window and switch average. A crash, a missing case or a below-target run fails the suite.
