# Hellforge balance report

Made by `npm run balance` from version 0.56.0: the playthrough bot (`tests/bot.ts`) plays every class through all three acts on Normal, on seeds 99, 7, 77, and the numbers below are averages over those runs.

The bot does not kite, never goes to town, hires no one and drinks a potion whenever it is hurt, so its numbers are not a player's. What they are good for is comparing the classes with each other, and comparing a change with the report before it. A class is flagged when it is out of line with the median of the classes.

To see what a change did, run it again and read the diff of this file.

## What stands out

### Likely problems

- **Hiveborn, Act 1**: 18 deaths a run, against a median of 6
- **Reaver, Act 3**: 23 deaths a run, against a median of 5

### Worth a look

- Hunter, Act 3: 98 potions a run, against a median of 46

## By act

Time, deaths and potions are totals for the act. Time to kill is seconds per monster killed.

### Act 1

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 25:04 | 5.3 | 187 | 3.5s | 93% | 12/12 |
| Arcanist | 17:39 | 6.3 | 83 | 2.5s | 94% | 12/12 |
| Hunter | 19:36 | 12 | 157 | 2.8s | 94% | 12/12 |
| Necromancer | 20:03 | 3 | 74 | 2.8s | 94% | 12/12 |
| Forgewright | 19:23 | 6.3 | 83 | 2.7s | 94% | 12/12 |
| Hiveborn | 22:34 | 18 | 123 | 3.2s | 94% | 12/12 |

### Act 2

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 21:00 | 4 | 106 | 3.1s | 95% | 12/12 |
| Arcanist | 12:32 | 4.3 | 44 | 1.9s | 95% | 12/12 |
| Hunter | 18:05 | 4 | 122 | 2.7s | 94% | 12/12 |
| Necromancer | 14:19 | 2.3 | 51 | 2.1s | 94% | 12/12 |
| Forgewright | 19:36 | 4 | 97 | 2.9s | 95% | 12/12 |
| Hiveborn | 16:13 | 1.3 | 68 | 2.4s | 95% | 12/12 |

### Act 3

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 17:19 | 23 | 85 | 3.7s | 95% | 9/9 |
| Arcanist | 10:58 | 5.7 | 43 | 2.3s | 96% | 9/9 |
| Hunter | 14:18 | 3.7 | 98 | 3.0s | 96% | 9/9 |
| Necromancer | 12:50 | 5.3 | 38 | 2.7s | 96% | 9/9 |
| Forgewright | 14:52 | 2.3 | 39 | 3.1s | 96% | 9/9 |
| Hiveborn | 13:35 | 2.3 | 49 | 2.8s | 96% | 9/9 |

## By area

Each cell is time in the area / deaths / potions. A dagger marks a boss that survived at least one run.

| Area | Level in | Reaver | Arcanist | Hunter | Necromancer | Forgewright | Hiveborn |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Cinder Fields | 1 | 2:52 / 0.3 / 26 | 2:09 / 0.7 / 8.3 | 2:36 / 0 / 10 | 2:19 / 0.3 / 13 | 2:40 / 0 / 15 | 2:19 / 0 / 8 |
| Hollow Cave | 3.2 | 2:23 / 0.7 / 20 | 1:24 / 0.3 / 3 | 1:53 / 1 / 9.3 | 1:40 / 0.3 / 8.7 | 2:13 / 1.7 / 11 | 1:54 / 0.7 / 9.3 |
| Gloomwood | 5.3 | 2:45 / 0 / 7 | 2:17 / 0 / 3.3 | 2:25 / 0.7 / 11 | 2:24 / 0.3 / 5.7 | 2:32 / 0 / 4 | 2:35 / 0 / 3.3 |
| Sunken Chapel | 7.4 | 3:27 / 0.7 / 20 | 2:14 / 0 / 7.3 | 4:05 / 3 / 42 | 3:24 / 0.3 / 14 | 2:53 / 1 / 14 | 3:34 / 7.7 / 22 |
| Catacombs Level 1 | 10 | 3:43 / 1.7 / 27 | 1:42 / 0 / 4.3 | 2:32 / 3.7 / 30 | 3:13 / 1 / 18 | 2:33 / 2 / 15 | 2:41 / 2.3 / 19 |
| Catacombs Level 2 | 12 | 5:57 / 1.7 / 66 | 2:59 / 1 / 15 | 3:23 / 2.3 / 37 | 3:53 / 0 / 11 | 3:31 / 1.7 / 15 | 5:21 / 5.3 / 43 |
| The Hellforge | 17 | 3:56 / 0.3 / 20 | 4:54 / 4.3 / 42 | 2:42 / 1 / 17 | 3:09 / 0.7 / 4 | 3:03 / 0 / 9.7 | 4:10 / 2 / 19 |
| The Ashfall Road | 20 | 1:44 / 0 / 1.7 | 1:29 / 0 / 1.3 | 1:39 / 0 / 9.3 | 1:51 / 0 / 7 | 1:31 / 0 / 0.7 | 1:21 / 0 / 3.3 |
| Cistern of Whispers | 21 | 3:02 / 0 / 13 | 1:26 / 0 / 1.7 | 2:55 / 1 / 11 | 1:37 / 0 / 4.7 | 2:18 / 0 / 10 | 2:10 / 0 / 8 |
| The Glass Sea | 23 | 3:07 / 0.7 / 20 | 1:33 / 0 / 3.7 | 2:06 / 0 / 18 | 1:54 / 0 / 9.3 | 2:48 / 1 / 20 | 2:25 / 0 / 13 |
| Carrion Mesa | 25 | 2:32 / 0.7 / 15 | 1:31 / 0.3 / 7 | 2:18 / 0.7 / 18 | 1:35 / 0.3 / 6.3 | 3:17 / 1 / 29 | 1:46 / 0 / 7 |
| Buried Imhara: The Bazaar | 27 | 2:16 / 0 / 10 | 1:06 / 0 / 1.7 | 1:47 / 0 / 15 | 1:23 / 0 / 3.3 | 2:10 / 0 / 7 | 1:43 / 0 / 3.7 |
| Buried Imhara: Hall of Dials | 28 | 4:19 / 1 / 27 | 2:47 / 1.7 / 14 | 3:35 / 0.3 / 28 | 2:49 / 0.3 / 9 | 3:44 / 1 / 16 | 3:15 / 0.7 / 13 |
| The Noon Vault | 31 | 3:60 / 1.7 / 21 | 2:40 / 2.3 / 14 | 3:45 / 2 / 23 | 3:10 / 1.7 / 11 | 3:49 / 1 / 15 | 3:33 / 0.7 / 20 |
| Rimefall Pass | 33 | 2:21 / 0.3 / 11 | 1:47 / 0 / 5 | 2:10 / 0.3 / 15 | 2:15 / 0 / 7.7 | 2:31 / 0.7 / 3.7 | 2:09 / 0 / 6.7 |
| The Drowned Mines | 35 | 4:52 / 10 / 29 | 2:55 / 2.7 / 12 | 3:25 / 1.3 / 21 | 2:43 / 1 / 6.7 | 3:27 / 0.3 / 9.3 | 3:00 / 0.7 / 10 |
| The Bellfounders' Halls | 37 | 5:37 / 12 / 33 | 2:55 / 3 / 21 | 4:02 / 0.7 / 35 | 3:45 / 3 / 15 | 3:21 / 0.7 / 12 | 3:44 / 0.3 / 20 |
| The Cold Furnace | 40 | 1:49 / 0 / 3 | 1:17 / 0 / 0.7 | 1:36 / 0.3 / 8.7 | 1:37 / 0 / 3 | 2:26 / 0.3 / 6 | 1:52 / 0.7 / 4.3 |
| The Hellforge's Heart | 41 | 2:40 / 0.7 / 9.3 | 2:04 / 0 / 4.3 | 3:05 / 1 / 18 | 2:30 / 1.3 / 5.3 | 3:08 / 0.3 / 8 | 2:49 / 0.7 / 7.7 |
