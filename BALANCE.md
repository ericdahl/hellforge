# Hellforge balance report

Made by `npm run balance` from version 0.92.0: the playthrough bot (`tests/bot.ts`) plays every class through all three acts on Normal, on seeds 99, 7, 77, and the numbers below are averages over those runs.

The bot does not kite, never goes to town, hires no one and drinks a potion whenever it is hurt, so its numbers are not a player's. What they are good for is comparing the classes with each other, and comparing a change with the report before it. A class is flagged when it is out of line with the median of the classes.

To see what a change did, run it again and read the diff of this file.

## What stands out

### Likely problems

- **Forgewright, The Noon Vault**: boss survived 1 of 3 runs
- **Hiveborn, The Noon Vault**: boss survived 1 of 3 runs
- **Forgewright, Act 2**: 15 deaths a run, against a median of 7
- **Hiveborn, Act 2**: 21 deaths a run, against a median of 7

### Worth a look

- Arcanist, The Hellforge: 363s, against a median of 205s
- Forgewright, The Noon Vault: 461s, against a median of 246s
- Hiveborn, The Noon Vault: 432s, against a median of 246s
- Reaver, Act 1: 218 potions a run, against a median of 100
- Hunter, Act 1: 207 potions a run, against a median of 100
- Necromancer, Act 1: 4 deaths a run, against a median of 12: much safer than the rest
- Hunter, Act 2: 1 deaths a run, against a median of 7: much safer than the rest

## By act

Time, deaths and potions are totals for the act. Time to kill is seconds per monster killed.

### Act 1

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 26:15 | 12 | 218 | 3.7s | 94% | 12/12 |
| Arcanist | 18:26 | 13 | 72 | 2.6s | 94% | 12/12 |
| Hunter | 22:10 | 13 | 207 | 3.1s | 95% | 12/12 |
| Necromancer | 20:21 | 4 | 67 | 2.9s | 94% | 12/12 |
| Forgewright | 21:38 | 13 | 117 | 3.1s | 94% | 12/12 |
| Hiveborn | 20:10 | 7 | 83 | 2.9s | 94% | 12/12 |

### Act 2

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 21:27 | 8.3 | 119 | 3.2s | 94% | 12/12 |
| Arcanist | 12:39 | 3.7 | 37 | 1.9s | 95% | 12/12 |
| Hunter | 16:36 | 1 | 120 | 2.5s | 95% | 12/12 |
| Necromancer | 16:23 | 5.7 | 41 | 2.4s | 95% | 12/12 |
| Forgewright | 22:26 | 15 | 84 | 3.3s | 94% | 11/12 |
| Hiveborn | 21:48 | 21 | 84 | 3.2s | 94% | 11/12 |

### Act 3

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 11:35 | 0 | 27 | 2.4s | 96% | 9/9 |
| Arcanist | 12:29 | 10 | 46 | 2.6s | 96% | 9/9 |
| Hunter | 13:59 | 5 | 100 | 2.9s | 96% | 9/9 |
| Necromancer | 12:45 | 2.3 | 33 | 2.7s | 96% | 9/9 |
| Forgewright | 15:07 | 3 | 64 | 3.2s | 96% | 9/9 |
| Hiveborn | 13:56 | 6.3 | 58 | 2.9s | 96% | 9/9 |

## By area

Each cell is time in the area / deaths / potions. A dagger marks a boss that survived at least one run.

| Area | Level in | Reaver | Arcanist | Hunter | Necromancer | Forgewright | Hiveborn |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Cinder Fields | 1 | 2:31 / 0 / 22 | 1:56 / 0.3 / 7.7 | 2:06 / 0 / 7 | 2:10 / 0 / 12 | 2:43 / 0 / 14 | 2:04 / 0 / 7.7 |
| Hollow Cave | 3 | 2:33 / 1 / 32 | 1:22 / 0 / 4.3 | 2:04 / 1 / 14 | 1:52 / 1 / 11 | 3:08 / 6 / 23 | 1:56 / 1 / 12 |
| Gloomwood | 5.3 | 3:03 / 0.7 / 13 | 2:05 / 0 / 1.3 | 2:34 / 0.3 / 16 | 2:18 / 0 / 5 | 2:46 / 0.3 / 7 | 2:30 / 0 / 1.7 |
| Sunken Chapel | 7 | 4:05 / 2.3 / 22 | 2:06 / 0.3 / 6.7 | 5:02 / 4.7 / 64 | 3:41 / 1.3 / 13 | 3:21 / 2.3 / 17 | 3:08 / 1.7 / 18 |
| Catacombs Level 1 | 10 | 3:02 / 0.3 / 25 | 1:34 / 0.3 / 1.7 | 2:22 / 1 / 28 | 2:53 / 0.3 / 9.3 | 2:37 / 2 / 17 | 2:39 / 1 / 15 |
| Catacombs Level 2 | 13 | 7:04 / 6.7 / 72 | 3:19 / 2 / 13 | 5:02 / 5.3 / 54 | 4:25 / 1 / 15 | 3:48 / 2 / 23 | 4:17 / 2.7 / 20 |
| The Hellforge | 17 | 3:57 / 1 / 32 | 6:03 / 9.7 / 38 | 3:00 / 0.3 / 24 | 3:01 / 0.3 / 1.3 | 3:15 / 0 / 17 | 3:36 / 0.7 / 8 |
| The Ashfall Road | 20 | 1:27 / 0 / 3.3 | 1:32 / 0 / 1.3 | 1:50 / 0 / 14 | 1:40 / 0 / 3.3 | 1:31 / 0 / 1 | 1:26 / 0 / 0 |
| Cistern of Whispers | 21 | 3:04 / 0.7 / 17 | 1:34 / 0 / 2 | 2:08 / 0 / 9.3 | 1:57 / 0 / 4 | 2:09 / 0 / 5.7 | 1:60 / 0 / 3.3 |
| The Glass Sea | 23 | 2:56 / 0.3 / 19 | 1:40 / 0.3 / 2 | 1:50 / 0 / 13 | 2:05 / 0 / 6 | 2:18 / 0.3 / 8.3 | 2:12 / 0.3 / 5.3 |
| Carrion Mesa | 25 | 2:33 / 2 / 18 | 1:25 / 0 / 6.3 | 1:50 / 0 / 12 | 1:44 / 0.3 / 6 | 2:44 / 1.7 / 19 | 2:20 / 2 / 10 |
| Buried Imhara: The Bazaar | 27 | 2:18 / 0 / 11 | 1:14 / 0 / 2 | 1:31 / 0 / 6.7 | 1:36 / 0 / 3 | 2:01 / 0 / 8 | 1:41 / 0 / 6 |
| Buried Imhara: Hall of Dials | 28 | 5:07 / 4 / 32 | 2:30 / 0.7 / 9.7 | 3:33 / 0 / 31 | 3:11 / 0.7 / 8.7 | 4:02 / 0.3 / 21 | 4:57 / 6.7 / 28 |
| The Noon Vault | 31 | 4:02 / 1.3 / 18 | 2:45 / 2.7 / 14 | 3:53 / 1 / 34 | 4:10 / 4.7 / 9.7 | 7:41 / 12 / 22 † | 7:12 / 12 / 31 † |
| Rimefall Pass | 33 | 2:06 / 0 / 4.7 | 1:48 / 0 / 3.3 | 2:00 / 0.3 / 16 | 2:14 / 0.3 / 4.7 | 2:04 / 0 / 3.3 | 2:12 / 0.7 / 8.3 |
| The Drowned Mines | 35 | 2:54 / 0 / 13 | 2:59 / 1.3 / 13 | 3:17 / 1 / 19 | 2:53 / 0.7 / 5 | 3:37 / 0.7 / 16 | 3:16 / 0.3 / 19 |
| The Bellfounders' Halls | 37 | 2:31 / 0 / 6 | 4:16 / 8.7 / 25 | 3:53 / 2.3 / 34 | 3:29 / 1.3 / 13 | 3:43 / 0.7 / 20 | 4:03 / 4.7 / 24 |
| The Cold Furnace | 40 | 1:37 / 0 / 1.3 | 1:11 / 0 / 1.3 | 1:48 / 0.3 / 12 | 1:43 / 0 / 4.7 | 2:24 / 1 / 12 | 1:59 / 0.7 / 3.7 |
| The Hellforge's Heart | 42 | 2:28 / 0 / 2.3 | 2:15 / 0 / 3.3 | 3:01 / 1 / 19 | 2:25 / 0 / 5 | 3:19 / 0.7 / 13 | 2:26 / 0 / 4 |
