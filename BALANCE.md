# Hellforge balance report

Made by `npm run balance` from version 0.62.0: the playthrough bot (`tests/bot.ts`) plays every class through all three acts on Normal, on seeds 99, 7, 77, and the numbers below are averages over those runs.

The bot does not kite, never goes to town, hires no one and drinks a potion whenever it is hurt, so its numbers are not a player's. What they are good for is comparing the classes with each other, and comparing a change with the report before it. A class is flagged when it is out of line with the median of the classes.

To see what a change did, run it again and read the diff of this file.

## What stands out

### Likely problems

- **Hunter, Act 1**: 14 deaths a run, against a median of 6
- **Forgewright, Act 1**: 12 deaths a run, against a median of 6

### Worth a look

- Hunter, Act 3: 129 potions a run, against a median of 58

## By act

Time, deaths and potions are totals for the act. Time to kill is seconds per monster killed.

### Act 1

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 21:41 | 5.3 | 173 | 3.1s | 94% | 12/12 |
| Arcanist | 17:57 | 4.7 | 81 | 2.5s | 94% | 12/12 |
| Hunter | 19:44 | 14 | 153 | 2.8s | 94% | 12/12 |
| Necromancer | 19:44 | 2.7 | 69 | 2.8s | 94% | 12/12 |
| Forgewright | 22:06 | 12 | 126 | 3.1s | 94% | 12/12 |
| Hiveborn | 19:39 | 6.3 | 81 | 2.8s | 94% | 12/12 |

### Act 2

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 19:34 | 8.7 | 130 | 2.9s | 94% | 12/12 |
| Arcanist | 12:42 | 3.3 | 43 | 1.9s | 94% | 12/12 |
| Hunter | 17:36 | 4 | 158 | 2.6s | 95% | 12/12 |
| Necromancer | 14:03 | 1.7 | 41 | 2.1s | 95% | 12/12 |
| Forgewright | 18:39 | 6 | 93 | 2.8s | 95% | 12/12 |
| Hiveborn | 17:16 | 3.7 | 66 | 2.5s | 95% | 12/12 |

### Act 3

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 13:13 | 4.7 | 67 | 2.8s | 96% | 9/9 |
| Arcanist | 10:10 | 1.3 | 32 | 2.1s | 96% | 9/9 |
| Hunter | 13:48 | 6 | 129 | 2.9s | 96% | 9/9 |
| Necromancer | 12:04 | 1.7 | 28 | 2.5s | 96% | 9/9 |
| Forgewright | 13:56 | 3 | 59 | 2.9s | 96% | 9/9 |
| Hiveborn | 13:38 | 1.7 | 56 | 2.9s | 96% | 9/9 |

## By area

Each cell is time in the area / deaths / potions. A dagger marks a boss that survived at least one run.

| Area | Level in | Reaver | Arcanist | Hunter | Necromancer | Forgewright | Hiveborn |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Cinder Fields | 1 | 2:41 / 0.3 / 24 | 2:13 / 0.7 / 8.7 | 2:36 / 0 / 10 | 2:19 / 0.3 / 13 | 2:52 / 0 / 15 | 2:11 / 0 / 8 |
| Hollow Cave | 3.3 | 2:22 / 0.7 / 19 | 1:21 / 0 / 3.3 | 1:53 / 1 / 9.3 | 1:39 / 0.3 / 8.3 | 2:26 / 1.7 / 17 | 1:50 / 1.7 / 10 |
| Gloomwood | 5.4 | 2:57 / 0.3 / 10 | 2:20 / 0 / 4 | 2:20 / 0.3 / 12 | 2:34 / 0.3 / 6.3 | 2:59 / 0 / 6.7 | 2:26 / 0 / 3.3 |
| Sunken Chapel | 7.3 | 3:28 / 1.7 / 22 | 2:15 / 0 / 6.7 | 3:14 / 2 / 30 | 3:25 / 0.7 / 13 | 3:38 / 4 / 24 | 2:60 / 1.7 / 13 |
| Catacombs Level 1 | 10 | 2:37 / 0.3 / 21 | 1:43 / 0 / 4.3 | 2:26 / 3 / 23 | 2:51 / 0 / 12 | 3:00 / 3.3 / 19 | 2:37 / 1.7 / 11 |
| Catacombs Level 2 | 12 | 4:16 / 2 / 50 | 2:52 / 0.7 / 12 | 4:27 / 7 / 44 | 4:23 / 1 / 16 | 3:56 / 2.3 / 30 | 4:01 / 1 / 24 |
| The Hellforge | 16 | 3:21 / 0 / 26 | 5:12 / 3.3 / 42 | 2:48 / 0.3 / 25 | 2:33 / 0 / 0.7 | 3:16 / 0.7 / 15 | 3:35 / 0.3 / 11 |
| The Ashfall Road | 20 | 1:34 / 0 / 3.7 | 1:35 / 0 / 3 | 1:44 / 0 / 16 | 1:40 / 0 / 3.7 | 1:34 / 0 / 3.3 | 1:32 / 0 / 1 |
| Cistern of Whispers | 21 | 2:35 / 0.3 / 21 | 1:41 / 0 / 3.3 | 2:53 / 1.7 / 20 | 1:32 / 0 / 3.3 | 2:29 / 0 / 13 | 2:03 / 0 / 5.3 |
| The Glass Sea | 23 | 2:39 / 0 / 23 | 1:34 / 0 / 4 | 1:56 / 0.7 / 19 | 1:54 / 0 / 6.7 | 2:50 / 2.3 / 15 | 2:22 / 0 / 14 |
| Carrion Mesa | 25 | 2:11 / 0.3 / 19 | 1:24 / 0.3 / 4.7 | 2:20 / 0 / 22 | 1:32 / 0.3 / 5.3 | 2:37 / 0.7 / 24 | 2:04 / 1 / 9.7 |
| Buried Imhara: The Bazaar | 27 | 2:14 / 1.7 / 15 | 1:06 / 0 / 0.7 | 1:29 / 0 / 13 | 1:41 / 0 / 4.7 | 1:52 / 0 / 3.7 | 1:40 / 0 / 2.7 |
| Buried Imhara: Hall of Dials | 28 | 4:13 / 3 / 29 | 2:48 / 1 / 12 | 3:29 / 0.3 / 36 | 2:44 / 0.3 / 9 | 3:52 / 2 / 16 | 3:33 / 0.7 / 16 |
| The Noon Vault | 31 | 4:08 / 3.3 / 19 | 2:34 / 2 / 15 | 3:45 / 1.3 / 32 | 3:01 / 1 / 8 | 3:25 / 1 / 18 | 4:02 / 2 / 16 |
| Rimefall Pass | 33 | 2:04 / 0 / 8 | 1:51 / 0 / 4.7 | 2:16 / 0 / 25 | 2:13 / 0 / 5.3 | 1:59 / 0 / 4.7 | 2:15 / 0 / 7.3 |
| The Drowned Mines | 35 | 3:09 / 1 / 23 | 2:30 / 0.3 / 7.7 | 3:35 / 1.7 / 32 | 2:20 / 0 / 4.3 | 2:52 / 0.3 / 13 | 3:07 / 0.7 / 13 |
| The Bellfounders' Halls | 37 | 2:57 / 0.7 / 17 | 2:50 / 1 / 17 | 3:38 / 2.3 / 37 | 3:09 / 1 / 11 | 3:33 / 1.3 / 19 | 3:23 / 0.7 / 18 |
| The Cold Furnace | 40 | 1:51 / 0 / 6.3 | 1:10 / 0 / 0.3 | 1:28 / 0.3 / 12 | 2:05 / 0.7 / 4.7 | 2:15 / 0.3 / 9.3 | 2:08 / 0 / 6 |
| The Hellforge's Heart | 41 | 3:12 / 3 / 13 | 1:50 / 0 / 2.3 | 2:51 / 1.7 / 23 | 2:17 / 0 / 2.7 | 3:16 / 1 / 14 | 2:45 / 0.3 / 11 |
