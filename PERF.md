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
| 2 | empty field | 18 | 66.7 | 5.2 | 356 |
| 2 | 3 monsters | 17 | 66.8 | 5.9 | 539 |
| 2 | 6 monsters | 16 | 83.4 | 6.2 | 722 |
| 2 | 12 monsters | 15 | 83.3 | 6.6 | 1088 |
| 2 | 6 monsters, hit flash | 16 | 83.2 | 7.1 | 722 |
| 2 | 6 monsters, chilled | 16 | 66.8 | 6.8 | 722 |
| 2 | boss hall, veil up | 18 | 66.7 | 6.0 | 365 |
| 2 | boss hall, fight | 15 | 66.8 | 7.8 | 709 |
| 1 | empty field | 52 | 33.4 | 3.8 | 356 |
| 1 | 3 monsters | 46 | 33.4 | 4.8 | 539 |
| 1 | 6 monsters | 42 | 33.4 | 5.5 | 722 |
| 1 | 12 monsters | 36 | 33.4 | 6.6 | 1088 |
| 1 | 6 monsters, hit flash | 39 | 33.4 | 6.0 | 722 |
| 1 | 6 monsters, chilled | 40 | 33.4 | 6.2 | 722 |
| 1 | boss hall, veil up | 47 | 33.4 | 5.6 | 365 |
| 1 | boss hall, fight | 37 | 33.4 | 7.4 | 709 |
