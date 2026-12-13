# Hellforge balance report

Made by `npm run balance` from version 0.78.0: the playthrough bot (`tests/bot.ts`) plays every class through all three acts on Normal, on seeds 99, 7, 77, and the numbers below are averages over those runs.

The bot does not kite, never goes to town, hires no one and drinks a potion whenever it is hurt, so its numbers are not a player's. What they are good for is comparing the classes with each other, and comparing a change with the report before it. A class is flagged when it is out of line with the median of the classes.

To see what a change did, run it again and read the diff of this file.

## What stands out

### Likely problems

- **Arcanist, The Noon Vault**: boss survived 1 of 3 runs
- **Arcanist, Act 2**: 14 deaths a run, against a median of 6
- **Forgewright, Act 2**: 12 deaths a run, against a median of 6
- **Arcanist, Act 3**: 13 deaths a run, against a median of 6
- **Necromancer, Act 3**: 24 deaths a run, against a median of 6

### Worth a look

- Necromancer, The Cold Furnace: 413s, against a median of 126s
- Necromancer, Act 1: 3 deaths a run, against a median of 10: much safer than the rest
- Reaver, Act 3: 1 deaths a run, against a median of 6: much safer than the rest
- Hunter, Act 3: 141 potions a run, against a median of 57

## By act

Time, deaths and potions are totals for the act. Time to kill is seconds per monster killed.

### Act 1

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 23:31 | 5 | 164 | 3.3s | 94% | 12/12 |
| Arcanist | 17:48 | 7 | 85 | 2.5s | 94% | 12/12 |
| Hunter | 20:42 | 13 | 169 | 2.9s | 94% | 12/12 |
| Necromancer | 18:34 | 3 | 63 | 2.6s | 94% | 12/12 |
| Forgewright | 23:13 | 15 | 133 | 3.3s | 94% | 12/12 |
| Hiveborn | 22:22 | 14 | 104 | 3.2s | 94% | 12/12 |

### Act 2

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 20:07 | 6.3 | 103 | 3.0s | 94% | 12/12 |
| Arcanist | 17:32 | 14 | 60 | 2.6s | 95% | 11/12 |
| Hunter | 16:35 | 2.3 | 124 | 2.4s | 95% | 12/12 |
| Necromancer | 14:20 | 1.7 | 48 | 2.1s | 95% | 12/12 |
| Forgewright | 20:54 | 12 | 103 | 3.1s | 94% | 12/12 |
| Hiveborn | 16:31 | 4.7 | 71 | 2.5s | 95% | 12/12 |

### Act 3

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 11:45 | 1 | 30 | 2.5s | 96% | 9/9 |
| Arcanist | 12:41 | 13 | 48 | 2.7s | 96% | 9/9 |
| Hunter | 15:36 | 9 | 141 | 3.3s | 96% | 9/9 |
| Necromancer | 17:05 | 24 | 55 | 3.6s | 96% | 9/9 |
| Forgewright | 15:07 | 3 | 61 | 3.2s | 96% | 9/9 |
| Hiveborn | 12:21 | 2 | 59 | 2.6s | 96% | 9/9 |

## By area

Each cell is time in the area / deaths / potions. A dagger marks a boss that survived at least one run.

| Area | Level in | Reaver | Arcanist | Hunter | Necromancer | Forgewright | Hiveborn |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Cinder Fields | 1 | 2:35 / 0.3 / 23 | 1:53 / 0.3 / 7.7 | 2:08 / 0 / 6.3 | 2:07 / 0 / 12 | 2:58 / 0 / 15 | 2:02 / 0 / 7.7 |
| Hollow Cave | 3 | 2:22 / 0.7 / 19 | 1:23 / 0 / 5.3 | 2:06 / 1.7 / 17 | 1:47 / 1 / 10 | 3:18 / 6 / 23 | 2:11 / 1.7 / 17 |
| Gloomwood | 5.3 | 2:44 / 0 / 2.3 | 2:07 / 0 / 2.7 | 2:27 / 0 / 10 | 2:23 / 0 / 5.7 | 2:44 / 0 / 6.7 | 2:31 / 0 / 4.3 |
| Sunken Chapel | 7 | 3:46 / 1 / 16 | 2:20 / 0.7 / 8.3 | 4:07 / 4.7 / 44 | 3:30 / 1 / 16 | 4:17 / 4 / 25 | 4:35 / 6.3 / 22 |
| Catacombs Level 1 | 10 | 3:05 / 0.7 / 17 | 1:40 / 0 / 3.3 | 2:27 / 1.7 / 26 | 2:40 / 0.3 / 11 | 2:43 / 2.3 / 15 | 2:32 / 1.3 / 15 |
| Catacombs Level 2 | 13 | 5:36 / 2 / 65 | 2:60 / 1 / 15 | 4:33 / 4.7 / 48 | 3:33 / 0.7 / 8.7 | 4:04 / 2.7 / 33 | 4:38 / 4 / 27 |
| The Hellforge | 17 | 3:24 / 0.3 / 22 | 5:25 / 5 / 42 | 2:55 / 0.3 / 18 | 2:34 / 0 / 0.3 | 3:08 / 0 / 16 | 3:53 / 1 / 11 |
| The Ashfall Road | 20 | 1:36 / 0 / 2.7 | 1:35 / 0 / 3 | 1:28 / 0 / 8.7 | 1:35 / 0 / 4.3 | 1:30 / 0 / 3 | 1:29 / 0 / 2 |
| Cistern of Whispers | 21 | 2:55 / 0.3 / 18 | 1:50 / 0 / 3 | 2:01 / 0 / 4.7 | 1:47 / 0 / 5.7 | 2:13 / 0 / 8 | 2:12 / 0 / 5.7 |
| The Glass Sea | 23 | 2:52 / 0 / 13 | 1:45 / 0.7 / 2.3 | 1:48 / 0 / 12 | 2:08 / 0.3 / 9.7 | 2:26 / 0.7 / 14 | 2:13 / 0.3 / 8.3 |
| Carrion Mesa | 25 | 2:38 / 2.7 / 20 | 1:30 / 0.7 / 6.3 | 2:03 / 0.3 / 16 | 1:44 / 0 / 6.3 | 2:57 / 2.3 / 24 | 2:00 / 0.3 / 16 |
| Buried Imhara: The Bazaar | 27 | 2:13 / 0 / 12 | 1:18 / 0 / 2.7 | 1:45 / 0 / 15 | 1:37 / 0 / 5.3 | 1:50 / 0 / 9 | 1:35 / 0 / 4 |
| Buried Imhara: Hall of Dials | 28 | 3:45 / 1.3 / 24 | 2:57 / 0.3 / 16 | 3:49 / 1 / 35 | 2:30 / 0.3 / 7 | 4:05 / 1.3 / 22 | 3:17 / 1.3 / 17 |
| The Noon Vault | 31 | 4:07 / 2 / 13 | 6:37 / 12 / 27 † | 3:42 / 1 / 32 | 2:60 / 1 / 10 | 5:53 / 7.7 / 23 | 3:44 / 2.7 / 18 |
| Rimefall Pass | 33 | 1:51 / 0 / 3.3 | 1:50 / 0.3 / 4.3 | 2:20 / 0 / 24 | 2:13 / 0 / 5.3 | 2:01 / 0 / 3.7 | 1:55 / 0 / 6 |
| The Drowned Mines | 35 | 3:20 / 1 / 13 | 2:30 / 0.7 / 10 | 3:40 / 2.7 / 30 | 2:17 / 0.3 / 4.3 | 4:05 / 1.3 / 21 | 2:38 / 0 / 13 |
| The Bellfounders' Halls | 37 | 2:32 / 0 / 5.7 | 4:27 / 11 / 27 | 4:28 / 3.3 / 49 | 3:17 / 1 / 12 | 3:54 / 1.3 / 18 | 3:20 / 1.3 / 21 |
| The Cold Furnace | 40 | 1:45 / 0 / 2.3 | 1:36 / 0 / 2 | 2:07 / 1.7 / 17 | 6:53 / 22 / 30 | 2:06 / 0 / 7.3 | 2:12 / 0.7 / 10 |
| The Hellforge's Heart | 42 | 2:17 / 0 / 5.3 | 2:20 / 0.7 / 4.3 | 3:02 / 1.3 / 20 | 2:24 / 0 / 4 | 3:01 / 0.3 / 11 | 2:18 / 0 / 8.3 |
