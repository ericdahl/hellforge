# Hellforge balance report

Made by `npm run balance` from version 0.107.0: the playthrough bot (`tests/bot.ts`) plays every class through all three acts on Normal, on seeds 99, 7, 77, and the numbers below are averages over those runs.

The bot does not kite (a Hunter only rolls away from what reaches it), never goes to town, hires no one and drinks a potion whenever it is hurt, so its numbers are not a player's. What they are good for is comparing the classes with each other, and comparing a change with the report before it. A class is flagged when it is out of line with the median of the classes.

To see what a change did, run it again and read the diff of this file.

## What stands out

### Likely problems

- **Necromancer, Act 3**: 10 deaths a run, against a median of 3

### Worth a look

- Necromancer, The Cold Furnace: 244s, against a median of 130s
- Hunter, Act 2: 165 potions a run, against a median of 74
- Hunter, Act 3: 150 potions a run, against a median of 45

## By act

Time, deaths and potions are totals for the act. Time to kill is seconds per monster killed.

### Act 1

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 22:43 | 5.7 | 168 | 3.2s | 94% | 12/12 |
| Arcanist | 15:11 | 2.3 | 50 | 2.1s | 94% | 12/12 |
| Hunter | 17:46 | 1.3 | 128 | 2.5s | 94% | 12/12 |
| Necromancer | 20:05 | 3.7 | 65 | 2.9s | 93% | 12/12 |
| Forgewright | 21:28 | 7.3 | 120 | 3.0s | 94% | 12/12 |
| Hiveborn | 20:01 | 7.3 | 87 | 2.8s | 94% | 12/12 |

### Act 2

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 19:21 | 3.7 | 70 | 2.9s | 94% | 12/12 |
| Arcanist | 10:27 | 0.3 | 29 | 1.5s | 95% | 12/12 |
| Hunter | 17:40 | 2 | 165 | 2.6s | 94% | 12/12 |
| Necromancer | 15:46 | 4.7 | 43 | 2.3s | 94% | 12/12 |
| Forgewright | 18:23 | 4 | 80 | 2.7s | 95% | 12/12 |
| Hiveborn | 17:07 | 3 | 78 | 2.5s | 95% | 12/12 |

### Act 3

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 12:53 | 2.7 | 42 | 2.7s | 96% | 9/9 |
| Arcanist | 11:19 | 3.3 | 35 | 2.4s | 96% | 9/9 |
| Hunter | 15:02 | 4.3 | 150 | 3.2s | 96% | 9/9 |
| Necromancer | 14:44 | 10 | 45 | 3.1s | 96% | 9/9 |
| Forgewright | 12:47 | 2.3 | 45 | 2.7s | 96% | 9/9 |
| Hiveborn | 13:18 | 0 | 45 | 2.8s | 96% | 9/9 |

## By area

Each cell is time in the area / deaths / potions. A dagger marks a boss that survived at least one run.

| Area | Level in | Reaver | Arcanist | Hunter | Necromancer | Forgewright | Hiveborn |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Cinder Fields | 1 | 2:30 / 0 / 22 | 1:56 / 0.3 / 7.7 | 2:10 / 0 / 6 | 2:10 / 0 / 12 | 2:43 / 0 / 14 | 2:04 / 0 / 7.7 |
| Hollow Cave | 3 | 2:35 / 1.3 / 30 | 1:22 / 0 / 4.3 | 1:52 / 0.3 / 5.7 | 1:52 / 1 / 11 | 2:37 / 2 / 19 | 1:56 / 1 / 12 |
| Gloomwood | 5.3 | 2:58 / 0.3 / 9.7 | 2:05 / 0 / 1.3 | 2:22 / 0 / 11 | 2:18 / 0 / 5 | 2:39 / 0 / 8.3 | 2:30 / 0 / 1.7 |
| Sunken Chapel | 7.1 | 3:36 / 1 / 15 | 2:06 / 0.3 / 6.3 | 3:07 / 0 / 34 | 3:41 / 1.3 / 13 | 3:56 / 2.7 / 29 | 3:06 / 1.7 / 17 |
| Catacombs Level 1 | 10 | 2:49 / 0.7 / 20 | 1:34 / 0.3 / 1.7 | 2:12 / 0.3 / 20 | 2:53 / 0.3 / 9.3 | 2:45 / 1.7 / 16 | 2:37 / 1 / 16 |
| Catacombs Level 2 | 13 | 4:58 / 2 / 54 | 2:32 / 0 / 5.7 | 3:12 / 0.7 / 29 | 4:23 / 1 / 14 | 3:42 / 1 / 19 | 4:29 / 3.3 / 22 |
| The Hellforge | 17 | 3:17 / 0.3 / 18 | 3:35 / 1.3 / 23 | 2:51 / 0 / 23 | 2:48 / 0 / 0.3 | 3:07 / 0 / 16 | 3:20 / 0.3 / 11 |
| The Ashfall Road | 20 | 1:33 / 0 / 3.7 | 1:34 / 0 / 2.7 | 1:56 / 0 / 21 | 1:41 / 0 / 3.7 | 1:30 / 0 / 2.7 | 1:24 / 0 / 2.3 |
| Cistern of Whispers | 21 | 2:28 / 0 / 7.3 | 1:18 / 0 / 1.7 | 1:48 / 0 / 14 | 1:50 / 0 / 3.7 | 2:27 / 0 / 7.7 | 2:00 / 0 / 9 |
| The Glass Sea | 23 | 2:39 / 0 / 14 | 1:28 / 0 / 1.7 | 1:59 / 0 / 18 | 2:07 / 0.3 / 5.3 | 2:33 / 0.7 / 14 | 2:18 / 0 / 8.3 |
| Carrion Mesa | 25 | 2:39 / 2.3 / 13 | 1:05 / 0 / 5.3 | 2:16 / 0.3 / 19 | 2:00 / 2 / 7.3 | 2:58 / 1.3 / 23 | 2:10 / 0.7 / 11 |
| Buried Imhara: The Bazaar | 27 | 2:15 / 0 / 4 | 0:60 / 0 / 1.3 | 1:60 / 0 / 21 | 1:33 / 0 / 3.7 | 1:53 / 0 / 5 | 1:38 / 0 / 6 |
| Buried Imhara: Hall of Dials | 28 | 3:48 / 0 / 15 | 2:06 / 0.3 / 7.3 | 3:50 / 0.7 / 37 | 3:22 / 1 / 11 | 3:31 / 0.7 / 14 | 3:45 / 1 / 21 |
| The Noon Vault | 31 | 3:60 / 1.3 / 12 | 1:58 / 0 / 8.7 | 3:51 / 1 / 35 | 3:14 / 1.3 / 8.7 | 3:32 / 1.3 / 13 | 3:52 / 1.3 / 21 |
| Rimefall Pass | 33 | 1:55 / 0 / 4.7 | 1:49 / 0 / 5.7 | 2:11 / 0 / 22 | 2:14 / 0 / 5 | 1:53 / 0.3 / 4 | 2:09 / 0 / 8 |
| The Drowned Mines | 35 | 3:56 / 1.7 / 17 | 2:45 / 0.7 / 7 | 3:02 / 0.3 / 28 | 2:21 / 0 / 4.3 | 2:40 / 0 / 11 | 2:59 / 0 / 10 |
| The Bellfounders' Halls | 37 | 2:32 / 0 / 8.3 | 3:35 / 2.7 / 18 | 4:28 / 2.3 / 48 | 3:37 / 2.3 / 14 | 2:57 / 0.3 / 12 | 3:26 / 0 / 18 |
| The Cold Furnace | 40 | 1:44 / 0 / 5 | 1:14 / 0 / 1 | 2:18 / 1 / 23 | 4:04 / 8 / 18 | 2:41 / 1.7 / 11 | 2:02 / 0 / 4.7 |
| The Hellforge's Heart | 42 | 2:47 / 1 / 6.7 | 1:56 / 0 / 3.7 | 3:02 / 0.7 / 29 | 2:29 / 0 / 4 | 2:35 / 0 / 6.7 | 2:41 / 0 / 4.3 |
