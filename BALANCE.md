# Hellforge balance report

Made by `npm run balance` from version 0.81.0: the playthrough bot (`tests/bot.ts`) plays every class through all three acts on Normal, on seeds 99, 7, 77, and the numbers below are averages over those runs.

The bot does not kite, never goes to town, hires no one and drinks a potion whenever it is hurt, so its numbers are not a player's. What they are good for is comparing the classes with each other, and comparing a change with the report before it. A class is flagged when it is out of line with the median of the classes.

To see what a change did, run it again and read the diff of this file.

## What stands out

### Likely problems

- **Forgewright, Act 1**: 14 deaths a run, against a median of 7

### Worth a look

- Necromancer, The Cold Furnace: 224s, against a median of 121s

## By act

Time, deaths and potions are totals for the act. Time to kill is seconds per monster killed.

### Act 1

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 22:06 | 6.3 | 148 | 3.1s | 93% | 12/12 |
| Arcanist | 16:38 | 7.3 | 69 | 2.4s | 94% | 12/12 |
| Hunter | 19:16 | 10 | 143 | 2.7s | 94% | 12/12 |
| Necromancer | 20:11 | 5 | 72 | 2.9s | 94% | 12/12 |
| Forgewright | 22:11 | 14 | 154 | 3.1s | 94% | 12/12 |
| Hiveborn | 20:46 | 4.7 | 97 | 2.9s | 94% | 12/12 |

### Act 2

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 21:13 | 7.3 | 100 | 3.2s | 94% | 12/12 |
| Arcanist | 12:57 | 4.3 | 46 | 1.9s | 95% | 12/12 |
| Hunter | 19:01 | 4 | 148 | 2.8s | 95% | 12/12 |
| Necromancer | 15:33 | 4.7 | 49 | 2.3s | 94% | 12/12 |
| Forgewright | 21:52 | 11 | 129 | 3.2s | 95% | 12/12 |
| Hiveborn | 17:18 | 7.3 | 85 | 2.6s | 95% | 12/12 |

### Act 3

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 13:13 | 3.7 | 50 | 2.8s | 96% | 9/9 |
| Arcanist | 12:46 | 6.7 | 49 | 2.7s | 96% | 9/9 |
| Hunter | 14:04 | 4.3 | 100 | 3.0s | 96% | 9/9 |
| Necromancer | 14:11 | 7.3 | 39 | 3.0s | 96% | 9/9 |
| Forgewright | 15:43 | 4.3 | 72 | 3.3s | 96% | 9/9 |
| Hiveborn | 13:11 | 1 | 57 | 2.8s | 96% | 9/9 |

## By area

Each cell is time in the area / deaths / potions. A dagger marks a boss that survived at least one run.

| Area | Level in | Reaver | Arcanist | Hunter | Necromancer | Forgewright | Hiveborn |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Cinder Fields | 1 | 2:30 / 0.3 / 20 | 1:52 / 0.3 / 7.3 | 2:08 / 0 / 6.3 | 2:07 / 0 / 12 | 2:58 / 0 / 15 | 2:02 / 0 / 7.7 |
| Hollow Cave | 3 | 2:12 / 0 / 20 | 1:21 / 0 / 5.7 | 2:03 / 1.7 / 16 | 1:47 / 0.7 / 11 | 3:00 / 5.3 / 28 | 1:56 / 1.7 / 13 |
| Gloomwood | 5.4 | 2:36 / 0 / 7.7 | 2:07 / 0 / 1.7 | 2:38 / 0 / 7.3 | 2:27 / 0 / 5.7 | 3:10 / 1.3 / 15 | 2:38 / 0 / 4.3 |
| Sunken Chapel | 7.1 | 3:20 / 0.7 / 18 | 2:13 / 0.7 / 7 | 4:09 / 5 / 39 | 3:52 / 2.7 / 15 | 3:42 / 3.3 / 28 | 3:15 / 1 / 18 |
| Catacombs Level 1 | 10 | 2:31 / 0.3 / 16 | 1:33 / 0 / 2.3 | 2:02 / 0.3 / 21 | 2:55 / 0.3 / 14 | 2:46 / 2.7 / 18 | 2:33 / 0 / 15 |
| Catacombs Level 2 | 13 | 5:34 / 4.7 / 47 | 2:51 / 1.7 / 12 | 3:12 / 2.7 / 30 | 4:06 / 1.3 / 12 | 3:33 / 1.3 / 30 | 4:33 / 1.7 / 28 |
| The Hellforge | 17 | 3:23 / 0.3 / 20 | 4:41 / 4.7 / 33 | 3:04 / 0.7 / 24 | 2:58 / 0 / 1.7 | 3:02 / 0.3 / 21 | 3:48 / 0.3 / 11 |
| The Ashfall Road | 20 | 1:35 / 0 / 1.7 | 1:25 / 0 / 1.7 | 1:42 / 0 / 18 | 1:51 / 0 / 6 | 1:29 / 0.3 / 5.7 | 1:24 / 0 / 1.7 |
| Cistern of Whispers | 21 | 2:39 / 0 / 16 | 1:40 / 0 / 2.3 | 2:24 / 0 / 14 | 1:52 / 0 / 5.7 | 2:10 / 0.3 / 14 | 2:09 / 0 / 7.7 |
| The Glass Sea | 23 | 2:44 / 0 / 13 | 1:42 / 0.3 / 3 | 2:11 / 0.3 / 22 | 2:03 / 0.7 / 6.3 | 2:22 / 1 / 12 | 2:08 / 0 / 10 |
| Carrion Mesa | 25 | 2:52 / 2.7 / 18 | 1:22 / 0.3 / 6.3 | 2:18 / 1.3 / 20 | 1:54 / 1.3 / 8.3 | 3:07 / 2.7 / 26 | 2:47 / 3.7 / 22 |
| Buried Imhara: The Bazaar | 27 | 2:04 / 0 / 8 | 1:11 / 0 / 2.7 | 1:48 / 0 / 12 | 1:30 / 0 / 4 | 2:13 / 0 / 12 | 1:48 / 0 / 8 |
| Buried Imhara: Hall of Dials | 28 | 4:05 / 0.7 / 21 | 2:40 / 0.7 / 15 | 3:40 / 0 / 30 | 2:56 / 0.7 / 10 | 4:12 / 1.3 / 29 | 3:39 / 2 / 22 |
| The Noon Vault | 31 | 5:15 / 4 / 22 | 2:57 / 3 / 15 | 4:57 / 2.3 / 32 | 3:28 / 2 / 8 | 6:18 / 5 / 30 | 3:23 / 1.7 / 14 |
| Rimefall Pass | 33 | 2:10 / 0.7 / 8.7 | 1:41 / 0 / 4 | 2:17 / 0.3 / 18 | 2:10 / 0 / 6 | 2:11 / 0 / 8.7 | 2:02 / 0 / 6 |
| The Drowned Mines | 35 | 3:30 / 2 / 16 | 2:41 / 1 / 12 | 4:01 / 1.7 / 28 | 2:29 / 0.7 / 5 | 3:39 / 1 / 21 | 3:02 / 0.3 / 16 |
| The Bellfounders' Halls | 37 | 2:50 / 0.7 / 12 | 5:09 / 5.7 / 27 | 3:28 / 0.7 / 31 | 3:24 / 1 / 12 | 3:49 / 0.7 / 24 | 3:26 / 0.3 / 20 |
| The Cold Furnace | 40 | 2:02 / 0.3 / 7.3 | 1:13 / 0 / 0.7 | 1:51 / 1.7 / 11 | 3:44 / 5.7 / 10 | 2:50 / 1.7 / 9.7 | 2:00 / 0 / 7 |
| The Hellforge's Heart | 41 | 2:41 / 0 / 6 | 2:02 / 0 / 5.3 | 2:26 / 0 / 11 | 2:24 / 0 / 5.3 | 3:14 / 1 / 9.3 | 2:41 / 0.3 / 7.7 |
