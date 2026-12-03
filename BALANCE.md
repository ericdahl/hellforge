# Hellforge balance report

Made by `npm run balance` from version 0.32.2: the playthrough bot (`tests/bot.ts`) plays every class through all three acts on Normal, on seeds 99, 7, 77, and the numbers below are averages over those runs.

The bot does not kite, never goes to town, hires no one and drinks a potion whenever it is hurt, so its numbers are not a player's. What they are good for is comparing the classes with each other, and comparing a change with the report before it. A class is flagged when it is out of line with the median of the classes.

To see what a change did, run it again and read the diff of this file.

## What stands out

### Likely problems

- **Arcanist, The Noon Vault**: boss survived 1 of 3 runs
- **Reaver, The Drowned Mines**: boss survived 1 of 3 runs
- **Arcanist, The Drowned Mines**: boss survived 1 of 3 runs
- **Arcanist, The Bellfounders' Halls**: boss survived 2 of 3 runs
- **Arcanist, The Hellforge's Heart**: boss survived 2 of 3 runs
- **Reaver, Act 2**: 36 deaths a run, against a median of 11
- **Arcanist, Act 2**: 104 deaths a run, against a median of 11
- **Reaver, Act 3**: 100 deaths a run, against a median of 28
- **Arcanist, Act 3**: 200 deaths a run, against a median of 28

### Worth a look

- Arcanist, Cistern of Whispers: 371s, against a median of 165s
- Arcanist, The Noon Vault: 636s, against a median of 359s
- Arcanist, Rimefall Pass: 344s, against a median of 195s
- Reaver, The Drowned Mines: 861s, against a median of 408s
- Arcanist, The Drowned Mines: 742s, against a median of 408s
- Arcanist, The Bellfounders' Halls: 859s, against a median of 426s
- Arcanist, The Hellforge's Heart: 741s, against a median of 371s
- Necromancer, Act 1: 3 deaths a run, against a median of 12: much safer than the rest
- Hiveborn, Act 3: 8 deaths a run, against a median of 28: much safer than the rest

## By act

Time, deaths and potions are totals for the act. Time to kill is seconds per monster killed.

### Act 1

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 25:23 | 11 | 238 | 3.6s | 93% | 12/12 |
| Arcanist | 19:46 | 16 | 89 | 2.8s | 94% | 12/12 |
| Hunter | 19:22 | 12 | 216 | 2.7s | 94% | 12/12 |
| Necromancer | 19:25 | 3.3 | 90 | 2.7s | 93% | 12/12 |
| Forgewright | 22:12 | 13 | 161 | 3.1s | 94% | 12/12 |
| Hiveborn | 20:18 | 9 | 91 | 2.9s | 93% | 12/12 |

### Act 2

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 32:53 | 36 | 289 | 4.9s | 94% | 12/12 |
| Arcanist | 37:18 | 104 | 213 | 5.8s | 91% | 11/12 |
| Hunter | 23:06 | 15 | 276 | 3.4s | 94% | 12/12 |
| Necromancer | 14:25 | 5 | 52 | 2.1s | 94% | 12/12 |
| Forgewright | 24:52 | 7.3 | 139 | 3.7s | 95% | 12/12 |
| Hiveborn | 19:54 | 7 | 78 | 2.9s | 95% | 12/12 |

### Act 3

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 43:03 | 100 | 363 | 9.4s | 92% | 8/9 |
| Arcanist | 50:38 | 200 | 276 | 12.1s | 84% | 4/9 |
| Hunter | 28:13 | 41 | 318 | 5.9s | 96% | 9/9 |
| Necromancer | 14:30 | 16 | 47 | 3.1s | 95% | 9/9 |
| Forgewright | 25:55 | 10 | 153 | 5.4s | 96% | 9/9 |
| Hiveborn | 19:37 | 8 | 95 | 4.1s | 96% | 9/9 |

## By area

Each cell is time in the area / deaths / potions. A dagger marks a boss that survived at least one run.

| Area | Level in | Reaver | Arcanist | Hunter | Necromancer | Forgewright | Hiveborn |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Cinder Fields | 1 | 2:57 / 0.3 / 30 | 2:12 / 0.7 / 11 | 2:31 / 0 / 14 | 2:19 / 0.3 / 16 | 2:43 / 0.3 / 19 | 2:13 / 0 / 13 |
| Hollow Cave | 3.1 | 2:31 / 1.3 / 27 | 1:29 / 0.3 / 5 | 1:59 / 1 / 15 | 1:41 / 0.7 / 9.7 | 2:28 / 2 / 17 | 1:52 / 0.7 / 13 |
| Gloomwood | 5.3 | 3:01 / 0.3 / 13 | 2:26 / 0.3 / 4 | 2:11 / 0 / 12 | 2:30 / 0.3 / 9.7 | 3:22 / 0.7 / 18 | 2:20 / 0 / 3 |
| Sunken Chapel | 7.3 | 4:06 / 3 / 33 | 2:54 / 1.7 / 13 | 3:56 / 5 / 62 | 3:29 / 0.3 / 19 | 3:54 / 5 / 31 | 2:43 / 1.3 / 13 |
| Catacombs Level 1 | 10 | 3:18 / 1.3 / 27 | 2:11 / 2 / 8.3 | 2:12 / 1 / 30 | 2:53 / 1.3 / 15 | 2:58 / 3.3 / 27 | 2:40 / 2 / 11 |
| Catacombs Level 2 | 12 | 5:46 / 3 / 76 | 3:38 / 3.7 / 21 | 3:38 / 4 / 51 | 3:60 / 0.3 / 18 | 3:34 / 1 / 32 | 4:52 / 3.3 / 24 |
| The Hellforge | 17 | 3:44 / 2 / 32 | 4:57 / 7.3 / 26 | 2:55 / 1 / 33 | 2:34 / 0 / 2.7 | 3:12 / 1 / 18 | 3:38 / 1.7 / 14 |
| The Ashfall Road | 20 | 1:54 / 0 / 7.3 | 2:02 / 0.7 / 2 | 1:44 / 0 / 16 | 1:44 / 0.3 / 6 | 1:47 / 0 / 4.3 | 1:33 / 0 / 1.7 |
| Cistern of Whispers | 21 | 3:13 / 0.7 / 27 | 6:11 / 16 / 29 | 2:58 / 2.7 / 21 | 1:49 / 0.3 / 6 | 2:31 / 0 / 13 | 2:16 / 0 / 6 |
| The Glass Sea | 23 | 3:57 / 3 / 34 | 3:16 / 4.7 / 13 | 2:15 / 0.3 / 24 | 1:58 / 0 / 8.3 | 3:09 / 1.7 / 19 | 2:38 / 0.3 / 13 |
| Carrion Mesa | 25 | 3:17 / 1 / 38 | 3:11 / 8.7 / 21 | 2:36 / 3 / 35 | 1:35 / 0.7 / 6 | 3:46 / 1 / 29 | 2:09 / 0.7 / 8.7 |
| Buried Imhara: The Bazaar | 27 | 3:24 / 3.7 / 32 | 2:52 / 8 / 18 | 2:11 / 1 / 25 | 1:31 / 0 / 5.3 | 2:15 / 0 / 11 | 1:59 / 0 / 3.3 |
| Buried Imhara: Hall of Dials | 28 | 7:41 / 12 / 79 | 9:10 / 30 / 60 | 5:10 / 2.7 / 72 | 2:39 / 0.3 / 9.3 | 5:37 / 2.3 / 29 | 4:39 / 2.3 / 21 |
| The Noon Vault | 31 | 9:27 / 15 / 72 | 10:36 / 36 / 70 † | 6:12 / 5.7 / 83 | 3:08 / 3.3 / 11 | 5:46 / 2.3 / 33 | 4:40 / 3.7 / 24 |
| Rimefall Pass | 33 | 5:03 / 4.3 / 49 | 5:44 / 17 / 26 | 3:09 / 1 / 35 | 2:12 / 0.3 / 6.3 | 3:21 / 0.3 / 16 | 2:17 / 0 / 6.7 |
| The Drowned Mines | 35 | 14:21 / 32 / 93 † | 12:22 / 46 / 69 † | 7:35 / 11 / 81 | 2:54 / 1 / 7.7 | 6:00 / 2.3 / 32 | 4:37 / 1 / 25 |
| The Bellfounders' Halls | 37 | 7:46 / 16 / 80 | 14:19 / 65 / 89 † | 6:59 / 9.7 / 98 | 4:34 / 10 / 19 | 7:14 / 4 / 54 | 5:17 / 2.7 / 31 |
| The Cold Furnace | 40 | 5:32 / 24 / 56 | 5:51 / 26 / 34 | 3:33 / 8 / 42 | 2:33 / 3 / 8 | 3:55 / 0.3 / 25 | 3:02 / 1.7 / 13 |
| The Hellforge's Heart | 41 | 10:21 / 23 / 86 | 12:21 / 45 / 57 † | 6:57 / 12 / 62 | 2:17 / 1 / 6 | 5:25 / 3.3 / 26 | 4:23 / 2.7 / 18 |
