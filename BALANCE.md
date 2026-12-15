# Hellforge balance report

Made by `npm run balance` from version 0.110.0: the playthrough bot (`tests/bot.ts`) plays every class through all three acts on Normal, on seeds 99, 7, 77, and the numbers below are averages over those runs.

The bot does not kite (a Hunter only rolls away from what reaches it), never goes to town, hires no one and drinks a potion whenever it is hurt, so its numbers are not a player's. What they are good for is comparing the classes with each other, and comparing a change with the report before it. A class is flagged when it is out of line with the median of the classes.

To see what a change did, run it again and read the diff of this file.

## What stands out

### Worth a look

- Hunter, Act 3: 89 potions a run, against a median of 43

## By act

Time, deaths and potions are totals for the act. Time to kill is seconds per monster killed.

### Act 1

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 21:32 | 5.3 | 163 | 3.2s | 94% | 12/12 |
| Arcanist | 14:40 | 3.3 | 53 | 2.2s | 94% | 12/12 |
| Hunter | 17:24 | 1.7 | 150 | 2.5s | 94% | 12/12 |
| Necromancer | 19:05 | 3.7 | 60 | 2.8s | 94% | 12/12 |
| Forgewright | 20:10 | 7.7 | 115 | 3.0s | 94% | 12/12 |
| Hiveborn | 19:33 | 6.7 | 82 | 2.9s | 94% | 12/12 |

### Act 2

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 19:13 | 4 | 124 | 2.8s | 94% | 12/12 |
| Arcanist | 10:52 | 1 | 28 | 1.6s | 95% | 12/12 |
| Hunter | 16:49 | 2 | 113 | 2.5s | 95% | 12/12 |
| Necromancer | 14:23 | 1 | 41 | 2.1s | 94% | 12/12 |
| Forgewright | 19:02 | 5 | 81 | 2.8s | 95% | 12/12 |
| Hiveborn | 16:58 | 2 | 67 | 2.5s | 95% | 12/12 |

### Act 3

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 14:36 | 3 | 52 | 3.1s | 96% | 9/9 |
| Arcanist | 10:04 | 1 | 33 | 2.2s | 96% | 9/9 |
| Hunter | 12:08 | 2 | 89 | 2.6s | 96% | 9/9 |
| Necromancer | 11:35 | 0.7 | 24 | 2.5s | 96% | 9/9 |
| Forgewright | 13:45 | 2.7 | 53 | 3.0s | 96% | 9/9 |
| Hiveborn | 11:22 | 0 | 31 | 2.4s | 96% | 9/9 |

## By area

Each cell is time in the area / deaths / potions. A dagger marks a boss that survived at least one run.

| Area | Level in | Reaver | Arcanist | Hunter | Necromancer | Forgewright | Hiveborn |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Cinder Fields | 1 | 2:30 / 0 / 22 | 1:56 / 0.3 / 7.7 | 2:10 / 0 / 6 | 2:10 / 0 / 12 | 2:43 / 0 / 14 | 2:04 / 0 / 7.7 |
| Hollow Cave | 3 | 2:35 / 1.3 / 30 | 1:22 / 0 / 4.3 | 1:52 / 0.3 / 5.7 | 1:52 / 1 / 11 | 2:37 / 2 / 19 | 1:56 / 1 / 12 |
| Gloomwood | 5.3 | 2:58 / 0.3 / 9.7 | 2:05 / 0 / 1.3 | 2:24 / 0 / 12 | 2:18 / 0 / 5 | 2:39 / 0 / 8.3 | 2:30 / 0 / 1.7 |
| Sunken Chapel | 7.1 | 3:36 / 1 / 15 | 2:06 / 0.3 / 6.3 | 3:57 / 1.3 / 50 | 3:41 / 1.3 / 13 | 3:56 / 2.7 / 29 | 3:06 / 1.7 / 17 |
| Catacombs Level 1 | 10 | 2:49 / 0.7 / 20 | 1:34 / 0.3 / 1.7 | 2:15 / 0 / 25 | 2:53 / 0.3 / 9.3 | 2:45 / 1.7 / 16 | 2:37 / 1 / 16 |
| Catacombs Level 2 | 13 | 3:36 / 1.3 / 44 | 1:52 / 0 / 4 | 2:17 / 0 / 26 | 2:50 / 1 / 7 | 2:24 / 1 / 13 | 3:04 / 2.3 / 17 |
| The Hellforge | 16 | 3:28 / 0.7 / 22 | 3:44 / 2.3 / 27 | 2:28 / 0 / 25 | 3:21 / 0 / 2.7 | 3:06 / 0.3 / 16 | 4:16 / 0.7 / 10 |
| The Ashfall Road | 20 | 1:28 / 0 / 4.7 | 1:25 / 0 / 1.7 | 1:45 / 0 / 13 | 1:56 / 0 / 4.7 | 1:36 / 0 / 2.7 | 1:39 / 0 / 4.7 |
| Cistern of Whispers | 21 | 2:45 / 0 / 18 | 1:27 / 0 / 1.7 | 1:52 / 0 / 14 | 1:54 / 0 / 3 | 2:24 / 0 / 10 | 2:24 / 0 / 5.3 |
| The Glass Sea | 23 | 2:46 / 0 / 18 | 1:27 / 0 / 2.3 | 2:02 / 0 / 11 | 2:07 / 0 / 7.3 | 2:14 / 0.3 / 11 | 2:41 / 0.7 / 11 |
| Carrion Mesa | 25 | 2:45 / 2.3 / 19 | 1:09 / 0 / 3 | 2:15 / 0.7 / 14 | 1:39 / 0.7 / 6.3 | 2:45 / 0.7 / 22 | 2:15 / 0.7 / 13 |
| Buried Imhara: The Bazaar | 27 | 2:07 / 0 / 10 | 0:57 / 0 / 1.3 | 1:46 / 0 / 13 | 1:39 / 0 / 4 | 2:02 / 0 / 6.7 | 1:42 / 0 / 3 |
| Buried Imhara: Hall of Dials | 28 | 3:57 / 0.7 / 31 | 2:25 / 0.7 / 9 | 3:40 / 0.3 / 27 | 2:50 / 0.3 / 9.3 | 4:46 / 3.7 / 17 | 3:06 / 0.3 / 12 |
| The Noon Vault | 31 | 3:25 / 1 / 22 | 2:03 / 0.3 / 8.7 | 3:28 / 1 / 22 | 2:18 / 0 / 6 | 3:14 / 0.3 / 11 | 3:11 / 0.3 / 18 |
| Rimefall Pass | 33 | 2:12 / 0.3 / 8 | 1:41 / 0 / 4.3 | 2:07 / 0.3 / 16 | 2:25 / 0 / 6.3 | 2:07 / 0.3 / 7.3 | 1:53 / 0 / 5 |
| The Drowned Mines | 35 | 4:29 / 1.7 / 24 | 2:14 / 0.3 / 8 | 2:40 / 0 / 20 | 2:45 / 0.3 / 6.7 | 3:24 / 1 / 14 | 2:36 / 0 / 9 |
| The Bellfounders' Halls | 37 | 3:16 / 0.7 / 12 | 2:33 / 0.7 / 16 | 3:32 / 1.7 / 26 | 2:49 / 0.3 / 6.3 | 3:31 / 1 / 18 | 2:58 / 0 / 12 |
| The Cold Furnace | 40 | 1:43 / 0 / 3.3 | 1:15 / 0 / 0.3 | 1:25 / 0 / 9.3 | 1:24 / 0 / 1 | 1:46 / 0 / 3 | 1:34 / 0 / 1.3 |
| The Hellforge's Heart | 41 | 2:56 / 0.3 / 5 | 2:21 / 0 / 4 | 2:25 / 0 / 18 | 2:13 / 0 / 4 | 2:58 / 0.3 / 11 | 2:22 / 0 / 3.7 |
