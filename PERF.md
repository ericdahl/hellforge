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
| 2 | empty field | 11 | 116.7 | 8.0 | 350 |
| 2 | 3 monsters | 12 | 100.1 | 8.0 | 533 |
| 2 | 6 monsters | 12 | 100.1 | 8.8 | 716 |
| 2 | 12 monsters | 10 | 149.9 | 11.2 | 1082 |
| 2 | 6 monsters, hit flash | 12 | 100.1 | 9.0 | 716 |
| 2 | 6 monsters, chilled | 11 | 133.4 | 11.9 | 716 |
| 2 | boss hall, veil up | 13 | 100.1 | 9.0 | 361 |
| 2 | boss hall, fight | 12 | 100.0 | 10.4 | 709 |
| 1 | empty field | 36 | 33.4 | 5.9 | 350 |
| 1 | 3 monsters | 33 | 33.4 | 7.2 | 533 |
| 1 | 6 monsters | 31 | 50.0 | 7.8 | 716 |
| 1 | 12 monsters | 24 | 66.7 | 10.3 | 1082 |
| 1 | 6 monsters, hit flash | 26 | 66.6 | 9.4 | 716 |
| 1 | 6 monsters, chilled | 33 | 50.0 | 7.7 | 716 |
| 1 | boss hall, veil up | 27 | 66.7 | 11.0 | 361 |
| 1 | boss hall, fight | 28 | 50.0 | 10.1 | 709 |
