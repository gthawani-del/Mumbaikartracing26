# Marine Drive V3.5 CPU validation

Game commit 4afd8c3. Main unchanged. The asset loader packs the largest sheets first, flushes canvas draws, releases source images even on errors and builds scenery after decoding. Frame pacing, native artwork and race rules are unchanged.

| Chromium workload | Races completed | Average FPS | Slowest transformation mean | Largest draw gap |
|---|---:|---:|---:|---:|
| Original eight cases | 8/8 | 29 | 28.77 | 50.6 ms |
| Mobile touch captures | 2/2 | 29 | 28.78 | 50.4 ms |
| Touch with 512 MiB, two CPU equivalents and no swap per browser test | 2/2 | 29 | 28.78 | 50.6 ms |
| Concurrent touch races sharing 1 GiB and four vCPUs without swap | 2/2 | 29 | 28.78 | 52.1 ms |

[Race measurements](v35-races.jsonl) include consecutive whole seconds, rolling one-second draw counts, raster widths, transformation means and job IDs. The concurrent pair peaked at 531,763,200 bytes combined with zero kernel OOM events in the test group. All 14 races completed three laps and six transformations. Mobile tests use Chromium touch and mobile emulation at 390×844 and 844×390 CSS pixels, DPR 2, tapping start and each swap. The other eight cases use the existing automated inputs. The videos are timestamped browser screencasts with no audio. The metrics count game draws, not physical screen presentation.

## Open limitations

The original crowded workspace still terminated Chromium with SIGKILL during a separate local test. Its system-wide OOM counter increased from 360 to 362 during that attempt. This is consistent with memory pressure but does not identify the killed processes. Do not claim a fix on that host. Physical Android and iOS hardware remains untested.

## Evidence

- [Standard matrix and mobile emulation](https://github.com/gthawani-del/Mumbaikartracing26/actions/runs/52420540747)
- [Concurrent test and memory counters](https://github.com/gthawani-del/Mumbaikartracing26/actions/runs/52420771643)
- [All 12 seeded visual checks matched V3.2](https://github.com/gthawani-del/Mumbaikartracing26/actions/runs/52420540649)
- [Timestamped replay exports](https://github.com/gthawani-del/Mumbaikartracing26/actions/runs/52420771514)
