# Hellforge balance report

Made by `npm run balance` from version 0.66.0: the playthrough bot (`tests/bot.ts`) plays every class through all three acts on Normal, on seeds 99, 7, 77, and the numbers below are averages over those runs.

The bot does not kite, never goes to town, hires no one and drinks a potion whenever it is hurt, so its numbers are not a player's. What they are good for is comparing the classes with each other, and comparing a change with the report before it. A class is flagged when it is out of line with the median of the classes.

To see what a change did, run it again and read the diff of this file.

## What stands out

### Likely problems

- **Hiveborn, Buried Imhara: Hall of Dials**: boss survived 1 of 3 runs
- **Hiveborn, The Noon Vault**: boss survived 1 of 3 runs
- **Forgewright, Act 1**: 16 deaths a run, against a median of 8
- **Arcanist, Act 2**: 12 deaths a run, against a median of 5
- **Hiveborn, Act 2**: 31 deaths a run, against a median of 5

### Worth a look

- Hiveborn, Buried Imhara: Hall of Dials: 451s, against a median of 207s
- Hiveborn, The Noon Vault: 449s, against a median of 235s
- Necromancer, Act 1: 2 deaths a run, against a median of 8: much safer than the rest
- Hunter, Act 3: 121 potions a run, against a median of 50

## By act

Time, deaths and potions are totals for the act. Time to kill is seconds per monster killed.

### Act 1

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 24:18 | 8.7 | 196 | 3.4s | 93% | 12/12 |
| Arcanist | 17:23 | 6 | 72 | 2.5s | 94% | 12/12 |
| Hunter | 18:58 | 6.3 | 162 | 2.7s | 94% | 12/12 |
| Necromancer | 19:09 | 2.3 | 60 | 2.7s | 94% | 12/12 |
| Forgewright | 21:45 | 16 | 122 | 3.1s | 94% | 12/12 |
| Hiveborn | 20:55 | 10 | 93 | 3.0s | 93% | 12/12 |

### Act 2

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 20:37 | 6.7 | 76 | 3.1s | 95% | 12/12 |
| Arcanist | 15:41 | 12 | 62 | 2.3s | 96% | 12/12 |
| Hunter | 16:08 | 2.7 | 109 | 2.4s | 95% | 12/12 |
| Necromancer | 14:01 | 2 | 36 | 2.1s | 95% | 12/12 |
| Forgewright | 17:23 | 3 | 66 | 2.6s | 94% | 12/12 |
| Hiveborn | 24:57 | 31 | 104 | 3.9s | 90% | 10/12 |

### Act 3

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 11:29 | 1.7 | 23 | 2.4s | 96% | 9/9 |
| Arcanist | 10:46 | 1.7 | 44 | 2.2s | 96% | 9/9 |
| Hunter | 14:20 | 6.3 | 121 | 3.0s | 96% | 9/9 |
| Necromancer | 12:27 | 2.3 | 26 | 2.6s | 96% | 9/9 |
| Forgewright | 16:46 | 5.3 | 79 | 3.5s | 96% | 9/9 |
| Hiveborn | 13:20 | 6 | 56 | 2.8s | 95% | 9/9 |

## By area

Each cell is time in the area / deaths / potions. A dagger marks a boss that survived at least one run.

| Area | Level in | Reaver | Arcanist | Hunter | Necromancer | Forgewright | Hiveborn |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Cinder Fields | 1 | 2:46 / 0.3 / 27 | 2:14 / 0.7 / 9 | 2:36 / 0 / 10 | 2:19 / 0.3 / 12 | 2:52 / 0 / 15 | 2:11 / 0 / 8 |
| Hollow Cave | 3.2 | 2:41 / 0.7 / 31 | 1:19 / 0 / 3 | 1:45 / 0.3 / 8.3 | 1:40 / 0.3 / 7 | 3:09 / 7.7 / 24 | 2:04 / 3 / 12 |
| Gloomwood | 5.3 | 3:08 / 0.3 / 20 | 2:17 / 0 / 2.7 | 2:20 / 0 / 11 | 2:31 / 0.3 / 6 | 2:48 / 0 / 8.7 | 2:15 / 0 / 2.3 |
| Sunken Chapel | 7.3 | 4:49 / 3.7 / 36 | 2:13 / 0.3 / 8 | 3:16 / 1 / 32 | 3:17 / 0.3 / 14 | 4:02 / 5 / 25 | 3:30 / 3.3 / 16 |
| Catacombs Level 1 | 10 | 2:53 / 0.7 / 21 | 1:36 / 0 / 3 | 2:21 / 1.3 / 30 | 2:58 / 0.3 / 12 | 2:30 / 1 / 17 | 2:41 / 1 / 15 |
| Catacombs Level 2 | 13 | 4:41 / 2.3 / 46 | 3:00 / 0.7 / 11 | 4:23 / 3 / 53 | 3:47 / 0.7 / 8.7 | 3:39 / 1.7 / 24 | 4:37 / 2 / 29 |
| The Hellforge | 17 | 3:20 / 0.7 / 15 | 4:42 / 4.3 / 35 | 2:18 / 0.7 / 19 | 2:38 / 0 / 0.3 | 2:45 / 0.7 / 8.3 | 3:37 / 1 / 11 |
| The Ashfall Road | 20 | 1:38 / 0 / 1 | 1:37 / 0 / 1.7 | 1:50 / 0 / 14 | 1:37 / 0 / 2 | 1:24 / 0 / 1 | 1:33 / 0 / 1 |
| Cistern of Whispers | 21 | 2:44 / 0 / 10 | 1:42 / 0 / 1.3 | 1:58 / 0 / 10 | 1:31 / 0 / 3.7 | 2:07 / 0 / 6.3 | 2:16 / 0 / 4.3 |
| The Glass Sea | 23 | 3:19 / 0.7 / 16 | 1:45 / 0.7 / 5 | 2:07 / 0.7 / 17 | 1:54 / 0 / 5 | 2:44 / 1 / 12 | 2:38 / 0 / 11 |
| Carrion Mesa | 25 | 2:26 / 0.3 / 14 | 1:25 / 0 / 6 | 1:49 / 0 / 9 | 1:40 / 0 / 8.3 | 2:14 / 0.3 / 16 | 1:47 / 0.3 / 9.3 |
| Buried Imhara: The Bazaar | 27 | 2:02 / 0 / 8.7 | 1:15 / 0 / 2.3 | 1:32 / 0 / 11 | 1:29 / 0 / 2.3 | 1:54 / 0 / 4.7 | 1:43 / 0 / 6.3 |
| Buried Imhara: Hall of Dials | 28 | 4:10 / 2.3 / 17 | 2:52 / 1.7 / 14 | 3:24 / 0.3 / 25 | 2:47 / 0.7 / 7 | 3:29 / 0 / 12 | 7:31 / 19 / 34 † |
| The Noon Vault | 31 | 4:18 / 3.3 / 9.7 | 5:04 / 9.7 / 32 | 3:28 / 1.7 / 23 | 3:03 / 1.3 / 7.7 | 3:32 / 1.7 / 13 | 7:29 / 11 / 37 † |
| Rimefall Pass | 33 | 1:51 / 0.3 / 1.7 | 1:43 / 0 / 4 | 2:07 / 0 / 19 | 2:12 / 0.3 / 3.7 | 2:04 / 0 / 4.3 | 2:22 / 0.3 / 9.3 |
| The Drowned Mines | 35 | 2:54 / 1 / 11 | 2:26 / 0.3 / 12 | 3:35 / 1.7 / 30 | 2:21 / 0 / 3.3 | 3:27 / 0.7 / 17 | 2:54 / 0.3 / 15 |
| The Bellfounders' Halls | 37 | 2:29 / 0 / 5 | 3:04 / 1.3 / 22 | 3:39 / 1.7 / 39 | 3:26 / 1 / 10 | 4:38 / 2 / 29 | 4:05 / 5 / 21 |
| The Cold Furnace | 40 | 1:38 / 0 / 1.7 | 1:21 / 0 / 0.3 | 1:32 / 0 / 12 | 2:03 / 0.7 / 4.7 | 2:44 / 1 / 11 | 1:49 / 0.3 / 3.3 |
| The Hellforge's Heart | 41 | 2:38 / 0.3 / 4 | 2:12 / 0 / 5.7 | 3:27 / 3 / 21 | 2:25 / 0.3 / 4.3 | 3:54 / 1.7 / 19 | 2:10 / 0 / 7.7 |
