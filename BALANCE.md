# Hellforge balance report

Made by `npm run balance` from version 0.32.1: the playthrough bot (`tests/bot.ts`) plays every class through all three acts on Normal, on seeds 99, 7, 77, and the numbers below are averages over those runs.

The bot does not kite, never goes to town, hires no one and drinks a potion whenever it is hurt, so its numbers are not a player's. What they are good for is comparing the classes with each other, and comparing a change with the report before it. A class is flagged when it is out of line with the median of the classes.

To see what a change did, run it again and read the diff of this file.

## What stands out

### Likely problems

- **Arcanist, The Noon Vault**: boss survived 1 of 3 runs
- **Arcanist, The Drowned Mines**: boss survived 1 of 3 runs
- **Arcanist, The Bellfounders' Halls**: boss survived 2 of 3 runs
- **Arcanist, The Hellforge's Heart**: boss survived 1 of 3 runs
- **Reaver, Act 2**: 23 deaths a run, against a median of 11
- **Arcanist, Act 2**: 114 deaths a run, against a median of 11
- **Arcanist, Act 3**: 187 deaths a run, against a median of 25

### Worth a look

- Reaver, Catacombs Level 2: 431s, against a median of 212s
- Arcanist, Cistern of Whispers: 365s, against a median of 152s
- Arcanist, Buried Imhara: Hall of Dials: 606s, against a median of 311s
- Arcanist, The Noon Vault: 657s, against a median of 341s
- Arcanist, The Drowned Mines: 737s, against a median of 420s
- Arcanist, The Bellfounders' Halls: 816s, against a median of 353s
- Arcanist, The Hellforge's Heart: 696s, against a median of 331s
- Necromancer, Act 3: 5 deaths a run, against a median of 25: much safer than the rest

## By act

Time, deaths and potions are totals for the act. Time to kill is seconds per monster killed.

### Act 1

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 26:08 | 12 | 235 | 3.7s | 93% | 12/12 |
| Arcanist | 18:54 | 17 | 85 | 2.7s | 93% | 12/12 |
| Hunter | 18:39 | 12 | 191 | 2.6s | 94% | 12/12 |
| Necromancer | 19:27 | 8 | 78 | 2.7s | 94% | 12/12 |
| Forgewright | 22:24 | 14 | 150 | 3.2s | 94% | 12/12 |
| Hiveborn | 20:01 | 9 | 106 | 2.8s | 93% | 12/12 |

### Act 2

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 27:59 | 23 | 202 | 4.2s | 94% | 12/12 |
| Arcanist | 39:02 | 114 | 223 | 6.1s | 91% | 11/12 |
| Hunter | 21:49 | 12 | 259 | 3.3s | 94% | 12/12 |
| Necromancer | 14:38 | 5.3 | 39 | 2.2s | 95% | 12/12 |
| Forgewright | 24:50 | 7.3 | 133 | 3.7s | 95% | 12/12 |
| Hiveborn | 20:25 | 9.3 | 95 | 3.0s | 95% | 12/12 |

### Act 3

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 31:59 | 39 | 218 | 6.7s | 96% | 9/9 |
| Arcanist | 45:59 | 187 | 277 | 10.3s | 89% | 5/9 |
| Hunter | 25:56 | 34 | 277 | 5.4s | 96% | 9/9 |
| Necromancer | 12:39 | 5 | 32 | 2.7s | 96% | 9/9 |
| Forgewright | 25:55 | 13 | 139 | 5.4s | 96% | 9/9 |
| Hiveborn | 20:19 | 15 | 120 | 4.3s | 96% | 9/9 |

## By area

Each cell is time in the area / deaths / potions. A dagger marks a boss that survived at least one run.

| Area | Level in | Reaver | Arcanist | Hunter | Necromancer | Forgewright | Hiveborn |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Cinder Fields | 1 | 2:57 / 0.3 / 30 | 2:12 / 0.7 / 11 | 2:31 / 0 / 14 | 2:19 / 0.3 / 16 | 2:43 / 0.3 / 19 | 2:13 / 0 / 13 |
| Hollow Cave | 3.1 | 2:32 / 1.3 / 24 | 1:27 / 0.7 / 4.7 | 1:56 / 1 / 15 | 1:42 / 1 / 9.7 | 2:34 / 2 / 18 | 1:48 / 0.3 / 14 |
| Gloomwood | 5.3 | 2:45 / 0 / 9.3 | 2:23 / 0.3 / 3.3 | 2:19 / 0 / 13 | 2:24 / 0.3 / 7.7 | 3:13 / 0.7 / 19 | 2:12 / 0 / 4.7 |
| Sunken Chapel | 7.3 | 3:50 / 3 / 26 | 2:42 / 1.7 / 10 | 3:54 / 5.3 / 62 | 3:34 / 1 / 17 | 3:59 / 5.3 / 27 | 2:42 / 1.3 / 16 |
| Catacombs Level 1 | 10 | 3:14 / 1 / 31 | 2:07 / 2 / 9 | 2:25 / 2 / 31 | 3:01 / 2 / 15 | 3:10 / 3.3 / 25 | 2:49 / 2.3 / 16 |
| Catacombs Level 2 | 12 | 7:11 / 6 / 88 | 3:18 / 3 / 18 | 3:01 / 3 / 35 | 3:29 / 0.7 / 9.3 | 3:36 / 2 / 26 | 4:51 / 3.7 / 29 |
| The Hellforge | 17 | 3:38 / 0 / 27 | 4:44 / 9 / 28 | 2:33 / 1 / 22 | 2:59 / 2.7 / 4.3 | 3:10 / 0.7 / 16 | 3:26 / 1.3 / 13 |
| The Ashfall Road | 20 | 1:39 / 0 / 5 | 1:59 / 0 / 3 | 1:49 / 0 / 18 | 1:46 / 0 / 4.3 | 1:46 / 0 / 3.7 | 1:19 / 0 / 2 |
| Cistern of Whispers | 21 | 2:56 / 0.3 / 18 | 6:05 / 10 / 29 | 2:30 / 1 / 18 | 1:49 / 0.3 / 3 | 2:33 / 0.3 / 12 | 2:14 / 0 / 10 |
| The Glass Sea | 23 | 3:10 / 1 / 25 | 3:53 / 8.3 / 17 | 2:14 / 0.3 / 26 | 1:57 / 0.3 / 6 | 3:02 / 1 / 20 | 2:41 / 2 / 9.3 |
| Carrion Mesa | 25 | 2:48 / 0.7 / 27 | 3:25 / 8.7 / 20 | 2:40 / 1.3 / 35 | 1:21 / 0 / 3.7 | 3:29 / 0.7 / 22 | 2:28 / 0.7 / 15 |
| Buried Imhara: The Bazaar | 27 | 2:49 / 2.7 / 20 | 2:37 / 5.7 / 14 | 2:18 / 1.3 / 24 | 1:32 / 0.3 / 3.7 | 2:37 / 0.3 / 10 | 2:02 / 0.3 / 7.3 |
| Buried Imhara: Hall of Dials | 28 | 6:24 / 6.3 / 54 | 10:06 / 42 / 73 | 4:43 / 3.3 / 64 | 3:15 / 1.3 / 9.3 | 5:36 / 3 / 31 | 4:45 / 2.7 / 28 |
| The Noon Vault | 31 | 8:12 / 12 / 53 | 10:57 / 39 / 67 † | 5:36 / 4.7 / 74 | 2:58 / 3 / 8.7 | 5:47 / 2 / 34 | 4:56 / 3.7 / 24 |
| Rimefall Pass | 33 | 3:39 / 1 / 24 | 3:14 / 3.7 / 12 | 3:18 / 1.3 / 35 | 2:03 / 0 / 3.7 | 3:26 / 2 / 18 | 2:47 / 1.3 / 13 |
| The Drowned Mines | 35 | 9:34 / 13 / 65 | 12:17 / 40 / 65 † | 7:56 / 12 / 67 | 2:25 / 0.3 / 5.7 | 6:03 / 3.7 / 31 | 4:44 / 3.7 / 28 |
| The Bellfounders' Halls | 37 | 5:56 / 5.3 / 50 | 13:36 / 71 / 100 † | 5:49 / 6.7 / 85 | 4:03 / 3.3 / 15 | 7:03 / 3 / 45 | 5:37 / 6.3 / 38 |
| The Cold Furnace | 40 | 3:43 / 4.3 / 23 | 5:16 / 26 / 37 | 3:12 / 4.3 / 35 | 1:47 / 0.7 / 3 | 4:01 / 2 / 22 | 2:40 / 1 / 13 |
| The Hellforge's Heart | 41 | 9:07 / 15 / 56 | 11:36 / 46 / 62 † | 5:41 / 9.7 / 55 | 2:20 / 0.7 / 5 | 5:22 / 2 / 24 | 4:30 / 3 / 27 |
