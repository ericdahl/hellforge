# Hellforge balance report

Made by `npm run balance` from version 0.41.0: the playthrough bot (`tests/bot.ts`) plays every class through all three acts on Normal, on seeds 99, 7, 77, and the numbers below are averages over those runs.

The bot does not kite, never goes to town, hires no one and drinks a potion whenever it is hurt, so its numbers are not a player's. What they are good for is comparing the classes with each other, and comparing a change with the report before it. A class is flagged when it is out of line with the median of the classes.

To see what a change did, run it again and read the diff of this file.

## What stands out

### Likely problems

- **Arcanist, The Noon Vault**: boss survived 1 of 3 runs
- **Reaver, The Drowned Mines**: boss survived 1 of 3 runs
- **Arcanist, The Drowned Mines**: boss survived 1 of 3 runs
- **Arcanist, The Hellforge's Heart**: boss survived 1 of 3 runs
- **Arcanist, Act 2**: 34 deaths a run, against a median of 12
- **Arcanist, Act 3**: 85 deaths a run, against a median of 25

### Worth a look

- Reaver, The Drowned Mines: 591s, against a median of 329s
- Arcanist, The Drowned Mines: 622s, against a median of 329s
- Arcanist, The Hellforge's Heart: 634s, against a median of 316s
- Arcanist, Act 1: 5 deaths a run, against a median of 15: much safer than the rest
- Necromancer, Act 1: 2 deaths a run, against a median of 15: much safer than the rest
- Reaver, Act 2: 293 potions a run, against a median of 133
- Necromancer, Act 3: 5 deaths a run, against a median of 25: much safer than the rest
- Forgewright, Act 3: 3 deaths a run, against a median of 25: much safer than the rest

## By act

Time, deaths and potions are totals for the act. Time to kill is seconds per monster killed.

### Act 1

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 25:56 | 18 | 270 | 3.7s | 93% | 12/12 |
| Arcanist | 15:55 | 4.7 | 61 | 2.2s | 94% | 12/12 |
| Hunter | 19:52 | 14 | 212 | 2.8s | 94% | 12/12 |
| Necromancer | 19:17 | 2.3 | 73 | 2.7s | 94% | 12/12 |
| Forgewright | 22:27 | 16 | 162 | 3.2s | 94% | 12/12 |
| Hiveborn | 21:00 | 15 | 126 | 3.0s | 93% | 12/12 |

### Act 2

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 31:38 | 17 | 293 | 4.7s | 94% | 12/12 |
| Arcanist | 24:17 | 34 | 124 | 3.7s | 93% | 11/12 |
| Hunter | 22:49 | 17 | 254 | 3.4s | 95% | 12/12 |
| Necromancer | 15:42 | 6.3 | 49 | 2.3s | 95% | 12/12 |
| Forgewright | 20:14 | 6.7 | 142 | 3.0s | 94% | 12/12 |
| Hiveborn | 20:11 | 5 | 123 | 3.0s | 95% | 12/12 |

### Act 3

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 36:05 | 40 | 277 | 7.8s | 93% | 8/9 |
| Arcanist | 37:26 | 85 | 202 | 8.6s | 87% | 7/9 |
| Hunter | 26:25 | 47 | 290 | 5.5s | 96% | 9/9 |
| Necromancer | 13:49 | 5.3 | 39 | 2.9s | 96% | 9/9 |
| Forgewright | 19:23 | 3.3 | 153 | 4.1s | 96% | 9/9 |
| Hiveborn | 19:11 | 9.3 | 136 | 4.0s | 96% | 9/9 |

## By area

Each cell is time in the area / deaths / potions. A dagger marks a boss that survived at least one run.

| Area | Level in | Reaver | Arcanist | Hunter | Necromancer | Forgewright | Hiveborn |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Cinder Fields | 1 | 2:57 / 0.3 / 30 | 2:06 / 0.3 / 11 | 2:31 / 0 / 14 | 2:19 / 0.3 / 16 | 2:43 / 0.3 / 19 | 2:13 / 0 / 13 |
| Hollow Cave | 3.2 | 2:33 / 2 / 28 | 1:26 / 0.3 / 4.3 | 1:59 / 1 / 15 | 1:41 / 0.7 / 10 | 2:28 / 2 / 17 | 1:52 / 0.7 / 13 |
| Gloomwood | 5.3 | 2:58 / 0 / 21 | 2:19 / 0.3 / 5.7 | 2:11 / 0 / 12 | 2:26 / 0 / 7.3 | 3:22 / 0.7 / 18 | 2:20 / 0 / 3 |
| Sunken Chapel | 7.3 | 4:07 / 2.7 / 39 | 2:15 / 0.7 / 6.3 | 4:10 / 5.7 / 65 | 3:11 / 0.3 / 17 | 3:57 / 5 / 31 | 2:54 / 1 / 13 |
| Catacombs Level 1 | 10 | 3:34 / 4 / 36 | 1:29 / 0 / 4 | 2:20 / 1.7 / 29 | 2:36 / 0.3 / 11 | 2:52 / 4.7 / 25 | 2:51 / 2.7 / 21 |
| Catacombs Level 2 | 12 | 5:59 / 8.7 / 82 | 2:41 / 0.3 / 11 | 3:50 / 5 / 49 | 3:55 / 0.3 / 8.7 | 3:46 / 2 / 32 | 5:26 / 10 / 49 |
| The Hellforge | 16 | 3:48 / 0.7 / 35 | 3:40 / 2.7 / 18 | 2:49 / 0.3 / 29 | 3:10 / 0.3 / 4 | 3:18 / 1.7 / 21 | 3:24 / 0.7 / 14 |
| The Ashfall Road | 20 | 1:46 / 0 / 7.3 | 1:50 / 0 / 0.3 | 1:50 / 0 / 17 | 1:50 / 0 / 5.7 | 1:32 / 0 / 5.3 | 1:26 / 0 / 4 |
| Cistern of Whispers | 21 | 2:53 / 0 / 27 | 2:35 / 2 / 8.3 | 2:52 / 2.3 / 21 | 1:39 / 0 / 6 | 2:24 / 0 / 10 | 2:06 / 0 / 14 |
| The Glass Sea | 23 | 3:30 / 0 / 39 | 2:34 / 2.3 / 10 | 2:14 / 1 / 19 | 2:06 / 0 / 8 | 2:35 / 1 / 20 | 2:36 / 0.3 / 20 |
| Carrion Mesa | 25 | 3:55 / 0.3 / 43 | 2:17 / 1.7 / 11 | 2:54 / 3.3 / 34 | 1:42 / 0 / 5.7 | 2:14 / 1 / 23 | 2:18 / 0.7 / 14 |
| Buried Imhara: The Bazaar | 27 | 3:18 / 2 / 31 | 2:04 / 2.3 / 9 | 2:12 / 1.3 / 20 | 1:46 / 0.3 / 4.7 | 2:10 / 0 / 11 | 2:12 / 0 / 9.7 |
| Buried Imhara: Hall of Dials | 28 | 7:24 / 5.3 / 77 | 4:58 / 6.3 / 35 | 5:14 / 3.3 / 78 | 2:52 / 1 / 7.7 | 4:22 / 2 / 32 | 4:52 / 2 / 31 |
| The Noon Vault | 31 | 8:52 / 9.7 / 67 | 7:59 / 19 / 51 † | 5:33 / 6 / 65 | 3:48 / 5 / 12 | 4:57 / 2.7 / 40 | 4:39 / 2 / 32 |
| Rimefall Pass | 33 | 3:59 / 1.3 / 29 | 2:29 / 0.3 / 5.7 | 3:06 / 1.7 / 34 | 2:23 / 0.3 / 5.7 | 2:25 / 0 / 14 | 2:35 / 0.7 / 17 |
| The Drowned Mines | 35 | 9:51 / 10 / 62 † | 10:22 / 24 / 57 † | 6:28 / 14 / 63 | 2:36 / 0.7 / 5.7 | 4:30 / 1 / 35 | 4:15 / 1.3 / 32 |
| The Bellfounders' Halls | 37 | 9:13 / 15 / 71 | 9:39 / 21 / 67 | 7:20 / 14 / 97 | 3:17 / 0.3 / 14 | 5:04 / 0.3 / 50 | 5:07 / 3.3 / 43 |
| The Cold Furnace | 40 | 4:29 / 3 / 40 | 4:22 / 12 / 26 | 3:16 / 4 / 39 | 2:07 / 1 / 6.3 | 3:08 / 0.7 / 24 | 3:00 / 2 / 15 |
| The Hellforge's Heart | 41 | 8:33 / 10 / 74 | 10:34 / 27 / 46 † | 6:15 / 13 / 58 | 3:27 / 3 / 7.7 | 4:17 / 1.3 / 29 | 4:14 / 2 / 30 |
