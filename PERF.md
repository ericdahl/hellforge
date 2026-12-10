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
| 2 | empty field | 13 | 100.0 | 7.6 | 350 |
| 2 | 3 monsters | 12 | 100.0 | 8.7 | 533 |
| 2 | 6 monsters | 12 | 116.7 | 8.8 | 716 |
| 2 | 12 monsters | 11 | 133.3 | 9.5 | 1082 |
| 2 | 6 monsters, hit flash | 11 | 116.7 | 10.5 | 716 |
| 2 | 6 monsters, chilled | 8 | 166.7 | 18.7 | 716 |
| 2 | boss hall, veil up | 13 | 116.7 | 9.9 | 361 |
| 2 | boss hall, fight | 12 | 116.7 | 11.1 | 709 |
| 1 | empty field | 33 | 50.0 | 6.8 | 350 |
| 1 | 3 monsters | 24 | 66.7 | 10.1 | 533 |
| 1 | 6 monsters | 31 | 49.9 | 7.8 | 716 |
| 1 | 12 monsters | 19 | 66.8 | 13.9 | 1082 |
| 1 | 6 monsters, hit flash | 31 | 50.0 | 8.7 | 716 |
| 1 | 6 monsters, chilled | 24 | 66.7 | 10.9 | 716 |
| 1 | boss hall, veil up | 32 | 50.0 | 8.4 | 361 |
| 1 | boss hall, fight | 29 | 50.0 | 10.0 | 709 |
