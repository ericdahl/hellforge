# Performance

Written by `npm run perf` (`perf/perf.spec.ts`). Each scene is the Cinder Fields at phone portrait size (390×844) with imps
standing around the hero and the world held still, drawn at a fixed pixel ratio for 3 seconds.

CPU slowed 4× (Intel(R) Xeon(R) Processor @ 2.30GHz). Headless Chromium paints in software rather than on a GPU,
so frame rates are not what a phone gets; compare a run against this file to see what a change moved. Script time is
the game's own drawing code only; the rest of each frame is the browser painting it. Canvas calls are fills, strokes,
rectangles, images and gradients per frame, which do not depend on the machine.

| Pixel ratio | Scene | Frames/s | Slowest 5% (ms) | Script ms/frame | Canvas calls/frame |
|---|---|---|---|---|---|
| 2 | empty field | 15 | 83.4 | 6.6 | 359 |
| 2 | 3 monsters | 13 | 116.6 | 8.2 | 526 |
| 2 | 6 monsters | 12 | 133.2 | 10.2 | 707 |
| 2 | 12 monsters | 12 | 100.0 | 9.4 | 1079 |
| 2 | 6 monsters, hit flash | 14 | 83.3 | 8.7 | 713 |
| 2 | 6 monsters, chilled | 14 | 83.4 | 9.1 | 714 |
| 1 | empty field | 42 | 33.4 | 5.1 | 350 |
| 1 | 3 monsters | 38 | 33.5 | 6.2 | 534 |
| 1 | 6 monsters | 35 | 33.4 | 6.8 | 712 |
| 1 | 12 monsters | 31 | 49.9 | 7.9 | 1081 |
| 1 | 6 monsters, hit flash | 34 | 33.4 | 7.6 | 714 |
| 1 | 6 monsters, chilled | 32 | 50.1 | 8.0 | 708 |
