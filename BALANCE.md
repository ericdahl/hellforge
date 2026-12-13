# Hellforge balance report

Made by `npm run balance` from version 0.94.0: the playthrough bot (`tests/bot.ts`) plays every class through all three acts on Normal, on seeds 99, 7, 77, and the numbers below are averages over those runs.

The bot does not kite, never goes to town, hires no one and drinks a potion whenever it is hurt, so its numbers are not a player's. What they are good for is comparing the classes with each other, and comparing a change with the report before it. A class is flagged when it is out of line with the median of the classes.

To see what a change did, run it again and read the diff of this file.

## What stands out

### Likely problems

- **Forgewright, Act 1**: 14 deaths a run, against a median of 7
- **Necromancer, Act 3**: 10 deaths a run, against a median of 3

### Worth a look

- Necromancer, The Cold Furnace: 244s, against a median of 113s
- Hunter, Act 3: 123 potions a run, against a median of 47

## By act

Time, deaths and potions are totals for the act. Time to kill is seconds per monster killed.

### Act 1

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 22:43 | 5.7 | 168 | 3.2s | 94% | 12/12 |
| Arcanist | 16:49 | 5.3 | 73 | 2.4s | 94% | 12/12 |
| Hunter | 21:59 | 13 | 211 | 3.1s | 95% | 12/12 |
| Necromancer | 20:05 | 3.7 | 65 | 2.9s | 93% | 12/12 |
| Forgewright | 22:00 | 14 | 128 | 3.1s | 94% | 12/12 |
| Hiveborn | 20:01 | 7.3 | 87 | 2.8s | 94% | 12/12 |

### Act 2

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 19:21 | 3.7 | 70 | 2.9s | 94% | 12/12 |
| Arcanist | 12:46 | 1.3 | 39 | 1.9s | 96% | 12/12 |
| Hunter | 17:26 | 5.7 | 140 | 2.6s | 95% | 12/12 |
| Necromancer | 15:46 | 4.7 | 43 | 2.3s | 94% | 12/12 |
| Forgewright | 19:00 | 2.3 | 75 | 2.8s | 95% | 12/12 |
| Hiveborn | 17:07 | 3 | 78 | 2.5s | 95% | 12/12 |

### Act 3

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 12:53 | 2.7 | 42 | 2.7s | 96% | 9/9 |
| Arcanist | 14:24 | 9.7 | 48 | 3.0s | 96% | 9/9 |
| Hunter | 14:20 | 4 | 123 | 3.0s | 96% | 9/9 |
| Necromancer | 14:44 | 10 | 45 | 3.1s | 96% | 9/9 |
| Forgewright | 13:39 | 0.7 | 55 | 2.9s | 96% | 9/9 |
| Hiveborn | 13:18 | 0 | 45 | 2.8s | 96% | 9/9 |

## By area

Each cell is time in the area / deaths / potions. A dagger marks a boss that survived at least one run.

| Area | Level in | Reaver | Arcanist | Hunter | Necromancer | Forgewright | Hiveborn |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Cinder Fields | 1 | 2:30 / 0 / 22 | 1:56 / 0.3 / 7.7 | 2:06 / 0 / 7 | 2:10 / 0 / 12 | 2:43 / 0 / 14 | 2:04 / 0 / 7.7 |
| Hollow Cave | 3 | 2:35 / 1.3 / 30 | 1:22 / 0 / 4.3 | 2:04 / 1 / 14 | 1:52 / 1 / 11 | 3:08 / 6.3 / 23 | 1:56 / 1 / 12 |
| Gloomwood | 5.3 | 2:58 / 0.3 / 9.7 | 2:05 / 0 / 1.3 | 2:41 / 1.3 / 18 | 2:18 / 0 / 5 | 2:56 / 0.7 / 9.7 | 2:30 / 0 / 1.7 |
| Sunken Chapel | 7 | 3:36 / 1 / 15 | 2:06 / 0.3 / 6.3 | 4:55 / 4 / 61 | 3:41 / 1.3 / 13 | 3:21 / 2.3 / 17 | 3:06 / 1.7 / 17 |
| Catacombs Level 1 | 10 | 2:49 / 0.7 / 20 | 1:36 / 0.3 / 2 | 2:51 / 2.7 / 32 | 2:53 / 0.3 / 9.3 | 2:43 / 2 / 19 | 2:37 / 1 / 16 |
| Catacombs Level 2 | 12 | 4:58 / 2 / 54 | 3:05 / 1 / 13 | 4:20 / 3.7 / 50 | 4:23 / 1 / 14 | 3:59 / 2 / 30 | 4:29 / 3.3 / 22 |
| The Hellforge | 17 | 3:17 / 0.3 / 18 | 4:39 / 3.3 / 38 | 3:01 / 0.3 / 30 | 2:48 / 0 / 0.3 | 3:10 / 0.7 / 15 | 3:20 / 0.3 / 11 |
| The Ashfall Road | 20 | 1:33 / 0 / 3.7 | 1:31 / 0 / 2 | 1:36 / 0 / 11 | 1:41 / 0 / 3.7 | 1:34 / 0 / 2 | 1:24 / 0 / 2.3 |
| Cistern of Whispers | 21 | 2:28 / 0 / 7.3 | 1:45 / 0 / 3 | 2:06 / 0 / 8.3 | 1:50 / 0 / 3.7 | 2:16 / 0 / 6 | 2:00 / 0 / 9 |
| The Glass Sea | 23 | 2:39 / 0 / 14 | 1:43 / 0 / 3.3 | 1:58 / 1 / 14 | 2:07 / 0.3 / 5.3 | 2:37 / 0.3 / 10 | 2:18 / 0 / 8.3 |
| Carrion Mesa | 25 | 2:39 / 2.3 / 13 | 1:22 / 0 / 6 | 2:04 / 2 / 18 | 2:00 / 2 / 7.3 | 2:48 / 1 / 18 | 2:10 / 0.7 / 11 |
| Buried Imhara: The Bazaar | 27 | 2:15 / 0 / 4 | 1:04 / 0 / 1.3 | 1:32 / 0 / 15 | 1:33 / 0 / 3.7 | 1:58 / 0 / 7 | 1:38 / 0 / 6 |
| Buried Imhara: Hall of Dials | 28 | 3:48 / 0 / 15 | 2:55 / 0.7 / 12 | 3:48 / 0.7 / 34 | 3:22 / 1 / 11 | 3:50 / 0 / 17 | 3:45 / 1 / 21 |
| The Noon Vault | 31 | 3:60 / 1.3 / 12 | 2:26 / 0.7 / 11 | 4:21 / 2 / 40 | 3:14 / 1.3 / 8.7 | 3:57 / 1 / 15 | 3:52 / 1.3 / 21 |
| Rimefall Pass | 33 | 1:55 / 0 / 4.7 | 1:38 / 0 / 2.3 | 2:14 / 0.7 / 19 | 2:14 / 0 / 5 | 2:17 / 0 / 8.3 | 2:09 / 0 / 8 |
| The Drowned Mines | 35 | 3:56 / 1.7 / 17 | 2:39 / 0.3 / 10 | 3:33 / 0.7 / 24 | 2:21 / 0 / 4.3 | 3:08 / 0.3 / 13 | 2:59 / 0 / 10 |
| The Bellfounders' Halls | 37 | 2:32 / 0 / 8.3 | 6:00 / 9.3 / 29 | 3:56 / 2 / 43 | 3:37 / 2.3 / 14 | 3:18 / 0 / 16 | 3:26 / 0 / 18 |
| The Cold Furnace | 40 | 1:44 / 0 / 5 | 1:37 / 0 / 1 | 1:35 / 0.3 / 15 | 4:04 / 8 / 18 | 2:16 / 0 / 8.3 | 2:02 / 0 / 4.7 |
| The Hellforge's Heart | 42 | 2:47 / 1 / 6.7 | 2:29 / 0 / 5.7 | 3:01 / 0.3 / 22 | 2:29 / 0 / 4 | 2:38 / 0.3 / 9.7 | 2:41 / 0 / 4.3 |
