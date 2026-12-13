# Performance

Written by `npm run perf` (`perf/perf.spec.ts`). Each scene is drawn at phone portrait size (390×844) with the world
and the weather held still, at a fixed pixel ratio for 3 seconds. The field scenes are the Cinder Fields with imps standing
around the hero. The boss hall scenes are the Sunken Chapel's hall: "veil up" has the hero two tiles outside its door
looking in at the veil and the sigil, "fight" has him inside with the boss awake and four imps round him.

CPU slowed 4× (Intel(R) Xeon(R) Processor). Headless Chromium paints in software rather than on a GPU,
so frame rates are not what a phone gets; compare a run against this file to see what a change moved. Script time is
the game's own drawing code only; the rest of each frame is the browser painting it. Canvas calls are fills, strokes,
rectangles, images and gradients per frame, which do not depend on the machine.

| Pixel ratio | Scene | Frames/s | Slowest 5% (ms) | Script ms/frame | Canvas calls/frame |
|---|---|---|---|---|---|
| 2 | empty field | 16 | 66.8 | 5.4 | 356 |
| 2 | 3 monsters | 15 | 83.4 | 6.3 | 539 |
| 2 | 6 monsters | 14 | 83.4 | 6.8 | 722 |
| 2 | 12 monsters | 13 | 99.9 | 8.2 | 1088 |
| 2 | 6 monsters, hit flash | 14 | 83.4 | 8.2 | 722 |
| 2 | 6 monsters, chilled | 14 | 83.4 | 7.9 | 722 |
| 2 | boss hall, veil up | 17 | 66.7 | 7.1 | 365 |
| 2 | boss hall, fight | 14 | 83.4 | 8.8 | 709 |
| 1 | empty field | 49 | 33.4 | 4.2 | 356 |
| 1 | 3 monsters | 42 | 33.4 | 5.3 | 539 |
| 1 | 6 monsters | 39 | 33.4 | 6.0 | 722 |
| 1 | 12 monsters | 34 | 33.4 | 7.3 | 1088 |
| 1 | 6 monsters, hit flash | 36 | 33.4 | 7.1 | 722 |
| 1 | 6 monsters, chilled | 38 | 33.4 | 6.6 | 722 |
| 1 | boss hall, veil up | 44 | 33.4 | 6.2 | 365 |
| 1 | boss hall, fight | 35 | 33.4 | 8.0 | 709 |
