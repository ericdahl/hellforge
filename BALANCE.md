# Hellforge balance report

Made by `npm run balance` from version 0.109.0: the playthrough bot (`tests/bot.ts`) plays every class through all three acts on Normal, on seeds 99, 7, 77, and the numbers below are averages over those runs.

The bot does not kite (a Hunter only rolls away from what reaches it), never goes to town, hires no one and drinks a potion whenever it is hurt, so its numbers are not a player's. What they are good for is comparing the classes with each other, and comparing a change with the report before it. A class is flagged when it is out of line with the median of the classes.

To see what a change did, run it again and read the diff of this file.

## What stands out

### Worth a look

- Hunter, Act 3: 100 potions a run, against a median of 43

## By act

Time, deaths and potions are totals for the act. Time to kill is seconds per monster killed.

### Act 1

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 22:43 | 5.7 | 168 | 3.2s | 94% | 12/12 |
| Arcanist | 15:11 | 2.3 | 50 | 2.1s | 94% | 12/12 |
| Hunter | 18:49 | 2.3 | 165 | 2.6s | 94% | 12/12 |
| Necromancer | 20:05 | 3.7 | 65 | 2.9s | 93% | 12/12 |
| Forgewright | 21:28 | 7.3 | 120 | 3.0s | 94% | 12/12 |
| Hiveborn | 20:01 | 7.3 | 87 | 2.8s | 94% | 12/12 |

### Act 2

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 18:47 | 2.7 | 71 | 2.8s | 94% | 12/12 |
| Arcanist | 10:27 | 0.3 | 31 | 1.5s | 95% | 12/12 |
| Hunter | 17:31 | 2.3 | 117 | 2.6s | 94% | 12/12 |
| Necromancer | 15:05 | 3.3 | 39 | 2.2s | 94% | 12/12 |
| Forgewright | 17:42 | 2.7 | 75 | 2.6s | 95% | 12/12 |
| Hiveborn | 16:27 | 1.7 | 71 | 2.4s | 95% | 12/12 |

### Act 3

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 11:45 | 0.7 | 37 | 2.5s | 96% | 9/9 |
| Arcanist | 10:59 | 3.3 | 41 | 2.4s | 96% | 9/9 |
| Hunter | 13:19 | 2 | 100 | 2.9s | 96% | 9/9 |
| Necromancer | 12:52 | 0.7 | 30 | 2.8s | 96% | 9/9 |
| Forgewright | 12:60 | 3 | 53 | 2.8s | 96% | 9/9 |
| Hiveborn | 12:50 | 0.3 | 45 | 2.8s | 96% | 9/9 |

## By area

Each cell is time in the area / deaths / potions. A dagger marks a boss that survived at least one run.

| Area | Level in | Reaver | Arcanist | Hunter | Necromancer | Forgewright | Hiveborn |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Cinder Fields | 1 | 2:30 / 0 / 22 | 1:56 / 0.3 / 7.7 | 2:10 / 0 / 6 | 2:10 / 0 / 12 | 2:43 / 0 / 14 | 2:04 / 0 / 7.7 |
| Hollow Cave | 3 | 2:35 / 1.3 / 30 | 1:22 / 0 / 4.3 | 1:52 / 0.3 / 5.7 | 1:52 / 1 / 11 | 2:37 / 2 / 19 | 1:56 / 1 / 12 |
| Gloomwood | 5.3 | 2:58 / 0.3 / 9.7 | 2:05 / 0 / 1.3 | 2:24 / 0 / 12 | 2:18 / 0 / 5 | 2:39 / 0 / 8.3 | 2:30 / 0 / 1.7 |
| Sunken Chapel | 7.1 | 3:36 / 1 / 15 | 2:06 / 0.3 / 6.3 | 3:57 / 1.3 / 50 | 3:41 / 1.3 / 13 | 3:56 / 2.7 / 29 | 3:06 / 1.7 / 17 |
| Catacombs Level 1 | 10 | 2:49 / 0.7 / 20 | 1:34 / 0.3 / 1.7 | 2:15 / 0 / 25 | 2:53 / 0.3 / 9.3 | 2:45 / 1.7 / 16 | 2:37 / 1 / 16 |
| Catacombs Level 2 | 13 | 4:58 / 2 / 54 | 2:32 / 0 / 5.7 | 3:39 / 0.7 / 44 | 4:23 / 1 / 14 | 3:42 / 1 / 19 | 4:29 / 3.3 / 22 |
| The Hellforge | 17 | 3:17 / 0.3 / 18 | 3:35 / 1.3 / 23 | 2:31 / 0 / 22 | 2:48 / 0 / 0.3 | 3:07 / 0 / 16 | 3:20 / 0.3 / 11 |
| The Ashfall Road | 20 | 1:33 / 0 / 3.7 | 1:34 / 0 / 2.7 | 1:38 / 0 / 11 | 1:41 / 0 / 3.7 | 1:30 / 0 / 2.7 | 1:24 / 0 / 2.3 |
| Cistern of Whispers | 21 | 2:28 / 0 / 7.3 | 1:18 / 0 / 1.7 | 2:01 / 0 / 11 | 1:50 / 0 / 3.7 | 2:27 / 0 / 7.7 | 2:00 / 0 / 9 |
| The Glass Sea | 23 | 2:39 / 0 / 14 | 1:28 / 0 / 1.7 | 2:02 / 0 / 12 | 2:07 / 0.3 / 5.3 | 2:33 / 0.7 / 14 | 2:18 / 0 / 8.3 |
| Carrion Mesa | 25 | 2:39 / 2.3 / 13 | 1:05 / 0 / 5.3 | 2:26 / 0.3 / 14 | 2:00 / 2 / 7.3 | 2:58 / 1.3 / 23 | 2:10 / 0.7 / 11 |
| Buried Imhara: The Bazaar | 27 | 2:15 / 0 / 4 | 0:60 / 0 / 1.3 | 1:52 / 0 / 13 | 1:33 / 0 / 3.7 | 1:53 / 0 / 5 | 1:38 / 0 / 6 |
| Buried Imhara: Hall of Dials | 28 | 3:48 / 0 / 15 | 2:06 / 0.3 / 7.3 | 3:48 / 0.3 / 33 | 3:22 / 1 / 11 | 3:31 / 0.7 / 14 | 3:45 / 1 / 21 |
| The Noon Vault | 31 | 3:25 / 0.3 / 14 | 1:57 / 0 / 11 | 3:44 / 1.7 / 24 | 2:33 / 0 / 4.3 | 2:50 / 0 / 8.3 | 3:13 / 0 / 13 |
| Rimefall Pass | 33 | 1:58 / 0.3 / 4.7 | 1:42 / 0 / 5 | 2:20 / 0 / 18 | 2:24 / 0 / 5.7 | 1:59 / 0.3 / 3.7 | 2:08 / 0 / 7.3 |
| The Drowned Mines | 35 | 3:04 / 0.3 / 15 | 2:39 / 1 / 11 | 3:17 / 0.7 / 25 | 3:10 / 0.7 / 8 | 2:58 / 1 / 13 | 3:16 / 0.3 / 13 |
| The Bellfounders' Halls | 37 | 2:40 / 0 / 10 | 3:10 / 2.3 / 19 | 3:36 / 1 / 31 | 3:07 / 0 / 11 | 3:22 / 1 / 20 | 3:20 / 0 / 15 |
| The Cold Furnace | 40 | 1:32 / 0 / 2.3 | 1:08 / 0 / 1 | 1:28 / 0 / 8.3 | 1:36 / 0 / 2 | 1:42 / 0 / 3.3 | 1:35 / 0 / 3.3 |
| The Hellforge's Heart | 41 | 2:31 / 0 / 5.3 | 2:20 / 0 / 5 | 2:37 / 0.3 / 18 | 2:34 / 0 / 3.7 | 2:59 / 0.7 / 14 | 2:32 / 0 / 6 |
