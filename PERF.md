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
| 2 | empty field | 16 | 83.3 | 5.8 | 350 |
| 2 | 3 monsters | 16 | 83.4 | 6.4 | 533 |
| 2 | 6 monsters | 14 | 100.0 | 7.2 | 716 |
| 2 | 12 monsters | 11 | 133.4 | 10.5 | 1082 |
| 2 | 6 monsters, hit flash | 15 | 100.1 | 6.7 | 716 |
| 2 | 6 monsters, chilled | 13 | 100.1 | 9.9 | 716 |
| 2 | boss hall, veil up | 17 | 83.4 | 3.5 | 361 |
| 2 | boss hall, fight | 16 | 83.4 | 5.8 | 709 |
| 1 | empty field | 35 | 49.9 | 5.4 | 350 |
| 1 | 3 monsters | 37 | 33.4 | 6.0 | 533 |
| 1 | 6 monsters | 35 | 50.0 | 6.5 | 716 |
| 1 | 12 monsters | 33 | 50.0 | 7.7 | 1082 |
| 1 | 6 monsters, hit flash | 33 | 50.1 | 7.4 | 716 |
| 1 | 6 monsters, chilled | 34 | 50.0 | 7.9 | 716 |
| 1 | boss hall, veil up | 43 | 33.4 | 6.3 | 361 |
| 1 | boss hall, fight | 33 | 50.0 | 8.1 | 709 |
