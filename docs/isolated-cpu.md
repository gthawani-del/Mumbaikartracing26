# Rickshaw isolated CPU benchmark

Use 21c88cf on dev/rickshaw-cpu-stable for the 29 Hz race target. It limits catch-up after delays and releases canvas storage after transfer. The menu retains its 30 Hz target.

Each case used a fresh four-vCPU Ubuntu VM running Chromium with software rendering. [Baseline jobs](https://github.com/gthawani-del/Mumbaikartracing26/actions/runs/52417631644) ran V3.2 then V3.3 sequentially per VM. [Final jobs](https://github.com/gthawani-del/Mumbaikartracing26/actions/runs/52419034327) used separate VMs. Each orientation (960×540 and 540×960) had two ordinary races, one Playwright recording and one timestamped browser capture. Each automated race included three laps and six transformations.

| Build and measurements | Finished | Mean FPS range | Fixed second FPS | Lowest switch mean | Longest draw gap |
|---|---:|---:|---:|---:|---:|
| [V3.2](isolated-v32.jsonl) | 8/8 | 29.97–29.99 | 28–31 | 29.69 | 132.2 ms |
| [V3.3](isolated-v33.jsonl) | 8/8 | 29.99 | 29–31 | 29.69 | 50.2 ms |
| [V3.4 stable](isolated-stable.jsonl) | 8/8 | 29.00 | 28–30 | 28.77 | 51.2 ms |

Fixed seconds count draws in consecutive complete seconds. Overlapping one-second windows starting at each draw had minima of 28, 30 and 29 respectively. Final overlapping counts peaked at 30. Draw timestamps measure game output, not physical screen presentation. The 29 Hz target trades one frame per second for ceiling headroom. Some frames still took three display refreshes at 60 Hz.

[Pixel comparison](https://github.com/gthawani-del/Mumbaikartracing26/actions/runs/52419257621) matched 12 seeded frames against V3.2 across both orientations including transformation. Only this visual check used controlled timing. Use the browser timestamp exports for real-time playback because the standard video recorder stretched elapsed time.

The [first limiter](isolated-rejected.jsonl) produced gaps up to 183.7 ms. The [intermediate build](isolated-v34.jsonl) reached 133.7 ms. Neither is recommended.

No isolated baseline or final crash reproduced. A shared-host crash remains unresolved. These tests do not establish stability under memory pressure or on physical phones.
