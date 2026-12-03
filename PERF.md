# Performance

Written by `npm run perf` (`perf/perf.spec.ts`). Each scene is drawn at phone portrait size (390×844) with the world
and the weather held still, at a fixed pixel ratio for 3 seconds. The field scenes are the Cinder Fields with imps standing
around the hero. The boss hall scenes are the Sunken Chapel's hall: "veil up" has the hero two tiles outside its door
looking in at the veil and the sigil, "fight" has him inside with the boss awake and four imps round him.

CPU slowed 4× (Intel(R) Xeon(R) Processor @ 2.30GHz). Headless Chromium paints in software rather than on a GPU,
so frame rates are not what a phone gets; compare a run against this file to see what a change moved. Script time is
the game's own drawing code only; the rest of each frame is the browser painting it. Canvas calls are fills, strokes,
rectangles, images and gradients per frame, which do not depend on the machine.

| Pixel ratio | Scene | Frames/s | Slowest 5% (ms) | Script ms/frame | Canvas calls/frame |
|---|---|---|---|---|---|
| 2 | empty field | 20 | 100.0 | 4.3 | 350 |
| 2 | 3 monsters | 17 | 100.0 | 5.2 | 533 |
| 2 | 6 monsters | 14 | 100.0 | 9.0 | 716 |
| 2 | 12 monsters | 13 | 116.7 | 8.4 | 1082 |
| 2 | 6 monsters, hit flash | 15 | 133.3 | 7.8 | 716 |
| 2 | 6 monsters, chilled | 11 | 150.1 | 11.9 | 716 |
| 2 | boss hall, veil up | 16 | 83.3 | 7.1 | 361 |
| 2 | boss hall, fight | 13 | 133.4 | 11.1 | 709 |
| 1 | empty field | 35 | 50.0 | 5.6 | 350 |
| 1 | 3 monsters | 40 | 33.4 | 5.3 | 533 |
| 1 | 6 monsters | 37 | 33.4 | 6.6 | 716 |
| 1 | 12 monsters | 34 | 49.9 | 7.5 | 1082 |
| 1 | 6 monsters, hit flash | 36 | 49.9 | 7.9 | 716 |
| 1 | 6 monsters, chilled | 35 | 50.0 | 6.7 | 716 |
| 1 | boss hall, veil up | 43 | 33.4 | 6.6 | 361 |
| 1 | boss hall, fight | 26 | 66.6 | 10.5 | 709 |
