# Hellforge balance report

Made by `npm run balance` from version 0.39.0: the playthrough bot (`tests/bot.ts`) plays every class through all three acts on Normal, on seeds 99, 7, 77, and the numbers below are averages over those runs.

The bot does not kite, never goes to town, hires no one and drinks a potion whenever it is hurt, so its numbers are not a player's. What they are good for is comparing the classes with each other, and comparing a change with the report before it. A class is flagged when it is out of line with the median of the classes.

To see what a change did, run it again and read the diff of this file.

## What stands out

### Likely problems

- **Arcanist, The Drowned Mines**: boss survived 1 of 3 runs
- **Arcanist, The Hellforge's Heart**: boss survived 1 of 3 runs
- **Reaver, Act 2**: 23 deaths a run, against a median of 11
- **Arcanist, Act 2**: 26 deaths a run, against a median of 11
- **Reaver, Act 3**: 40 deaths a run, against a median of 19
- **Arcanist, Act 3**: 77 deaths a run, against a median of 19

### Worth a look

- Reaver, The Noon Vault: 593s, against a median of 336s
- Arcanist, The Drowned Mines: 560s, against a median of 313s
- Arcanist, The Hellforge's Heart: 601s, against a median of 298s
- Arcanist, Act 1: 4 deaths a run, against a median of 14: much safer than the rest
- Reaver, Act 2: 239 potions a run, against a median of 115
- Hunter, Act 2: 232 potions a run, against a median of 115
- Necromancer, Act 2: 2 deaths a run, against a median of 11: much safer than the rest
- Forgewright, Act 3: 4 deaths a run, against a median of 19: much safer than the rest

## By act

Time, deaths and potions are totals for the act. Time to kill is seconds per monster killed.

### Act 1

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 25:45 | 19 | 252 | 3.6s | 93% | 12/12 |
| Arcanist | 16:02 | 4.3 | 62 | 2.3s | 94% | 12/12 |
| Hunter | 19:29 | 12 | 202 | 2.7s | 94% | 12/12 |
| Necromancer | 20:34 | 6.7 | 91 | 2.9s | 94% | 12/12 |
| Forgewright | 22:37 | 16 | 162 | 3.2s | 93% | 12/12 |
| Hiveborn | 20:44 | 15 | 120 | 2.9s | 93% | 12/12 |

### Act 2

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 33:55 | 23 | 239 | 5.0s | 95% | 12/12 |
| Arcanist | 22:45 | 26 | 102 | 3.4s | 94% | 12/12 |
| Hunter | 20:60 | 14 | 232 | 3.1s | 95% | 12/12 |
| Necromancer | 14:49 | 2.3 | 46 | 2.2s | 95% | 12/12 |
| Forgewright | 22:50 | 6.3 | 97 | 3.4s | 95% | 12/12 |
| Hiveborn | 21:30 | 8 | 128 | 3.2s | 95% | 12/12 |

### Act 3

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 31:06 | 40 | 235 | 6.5s | 96% | 9/9 |
| Arcanist | 33:58 | 77 | 192 | 7.7s | 89% | 7/9 |
| Hunter | 21:36 | 25 | 251 | 4.5s | 96% | 9/9 |
| Necromancer | 15:20 | 12 | 50 | 3.2s | 96% | 9/9 |
| Forgewright | 22:01 | 4.3 | 86 | 4.6s | 96% | 9/9 |
| Hiveborn | 20:01 | 12 | 131 | 4.2s | 96% | 9/9 |

## By area

Each cell is time in the area / deaths / potions. A dagger marks a boss that survived at least one run.

| Area | Level in | Reaver | Arcanist | Hunter | Necromancer | Forgewright | Hiveborn |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Cinder Fields | 1 | 2:57 / 0.3 / 30 | 2:06 / 0.3 / 11 | 2:31 / 0 / 14 | 2:19 / 0.3 / 16 | 2:43 / 0.3 / 19 | 2:13 / 0 / 13 |
| Hollow Cave | 3.2 | 2:33 / 2 / 28 | 1:26 / 0.3 / 4.3 | 1:59 / 1 / 15 | 1:41 / 0.7 / 9.7 | 2:28 / 2 / 17 | 1:52 / 0.7 / 13 |
| Gloomwood | 5.3 | 2:58 / 0 / 21 | 2:19 / 0.3 / 5.7 | 2:11 / 0 / 12 | 2:30 / 0.3 / 9.7 | 3:22 / 0.7 / 18 | 2:20 / 0 / 3 |
| Sunken Chapel | 7.3 | 4:07 / 2.7 / 39 | 2:15 / 0.7 / 6.3 | 4:10 / 5.7 / 65 | 3:15 / 0.3 / 16 | 3:57 / 5 / 31 | 2:54 / 1 / 13 |
| Catacombs Level 1 | 10 | 3:34 / 4 / 36 | 1:29 / 0 / 4 | 2:20 / 1.7 / 29 | 2:55 / 0.3 / 18 | 2:52 / 4.7 / 25 | 2:51 / 2.7 / 21 |
| Catacombs Level 2 | 12 | 6:06 / 9.3 / 82 | 2:43 / 0.7 / 9.7 | 3:34 / 3.7 / 44 | 5:09 / 4.7 / 20 | 3:55 / 2.3 / 33 | 5:04 / 9.7 / 44 |
| The Hellforge | 17 | 3:30 / 0.7 / 16 | 3:45 / 2 / 21 | 2:42 / 0 / 24 | 2:45 / 0 / 2 | 3:19 / 1 / 20 | 3:30 / 1 / 12 |
| The Ashfall Road | 20 | 1:43 / 0 / 4.3 | 1:39 / 0 / 0 | 1:48 / 0 / 17 | 1:51 / 0 / 6 | 1:43 / 0 / 5 | 1:36 / 0 / 4 |
| Cistern of Whispers | 21 | 3:57 / 2.3 / 21 | 2:26 / 1.7 / 6 | 2:12 / 1 / 16 | 1:55 / 0.3 / 5.7 | 2:28 / 0 / 14 | 2:30 / 0 / 13 |
| The Glass Sea | 23 | 3:34 / 0.3 / 28 | 2:22 / 1.3 / 6 | 2:13 / 0.3 / 23 | 2:04 / 0 / 8.7 | 2:48 / 0.3 / 14 | 2:45 / 1 / 18 |
| Carrion Mesa | 25 | 3:26 / 0.3 / 25 | 2:08 / 0.7 / 7.3 | 2:15 / 0.7 / 26 | 1:42 / 0.3 / 6 | 3:21 / 1 / 20 | 2:56 / 1.7 / 20 |
| Buried Imhara: The Bazaar | 27 | 3:22 / 0 / 24 | 1:46 / 1 / 4.3 | 1:54 / 0.7 / 21 | 1:33 / 0.3 / 4.3 | 2:19 / 0 / 4 | 2:10 / 0 / 12 |
| Buried Imhara: Hall of Dials | 28 | 8:00 / 9 / 65 | 4:51 / 4.7 / 33 | 4:45 / 3.7 / 61 | 2:59 / 1 / 8.7 | 4:51 / 2.7 / 19 | 4:45 / 1.7 / 31 |
| The Noon Vault | 31 | 9:53 / 11 / 71 | 7:31 / 17 / 45 | 5:53 / 7.3 / 68 | 2:45 / 0.3 / 7 | 5:19 / 2.3 / 21 | 4:49 / 3.7 / 30 |
| Rimefall Pass | 33 | 4:29 / 3 / 31 | 2:19 / 0 / 6.7 | 2:53 / 0 / 37 | 2:32 / 0.7 / 8 | 2:54 / 0 / 5.7 | 2:47 / 1 / 13 |
| The Drowned Mines | 35 | 7:24 / 7.3 / 56 | 9:20 / 18 / 55 † | 5:26 / 9.3 / 58 | 2:45 / 0.3 / 6.7 | 4:51 / 1.7 / 18 | 4:59 / 3.7 / 35 |
| The Bellfounders' Halls | 37 | 6:19 / 5.7 / 51 | 8:30 / 26 / 67 | 5:14 / 3.7 / 77 | 4:20 / 4.7 / 14 | 5:51 / 1.3 / 29 | 5:39 / 4.3 / 49 |
| The Cold Furnace | 40 | 4:35 / 3.7 / 33 | 3:48 / 11 / 19 | 2:46 / 2.7 / 32 | 2:21 / 2.7 / 10 | 3:44 / 0.7 / 14 | 2:22 / 0.3 / 9.7 |
| The Hellforge's Heart | 41 | 8:19 / 20 / 65 | 10:01 / 22 / 44 † | 5:16 / 9 / 46 | 3:22 / 4 / 11 | 4:41 / 0.7 / 19 | 4:14 / 2.3 / 24 |
