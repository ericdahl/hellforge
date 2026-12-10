# Hellforge balance report

Made by `npm run balance` from version 0.42.0: the playthrough bot (`tests/bot.ts`) plays every class through all three acts on Normal, on seeds 99, 7, 77, and the numbers below are averages over those runs.

The bot does not kite, never goes to town, hires no one and drinks a potion whenever it is hurt, so its numbers are not a player's. What they are good for is comparing the classes with each other, and comparing a change with the report before it. A class is flagged when it is out of line with the median of the classes.

To see what a change did, run it again and read the diff of this file.

## What stands out

### Likely problems

- **Arcanist, The Noon Vault**: boss survived 1 of 3 runs
- **Arcanist, The Drowned Mines**: boss survived 1 of 3 runs
- **Hunter, Act 1**: 12 deaths a run, against a median of 6
- **Arcanist, Act 2**: 34 deaths a run, against a median of 9
- **Arcanist, Act 3**: 78 deaths a run, against a median of 19

### Worth a look

- Arcanist, The Noon Vault: 512s, against a median of 290s
- Arcanist, The Drowned Mines: 578s, against a median of 301s
- Arcanist, The Hellforge's Heart: 583s, against a median of 308s
- Hiveborn, Act 3: 6 deaths a run, against a median of 19: much safer than the rest

## By act

Time, deaths and potions are totals for the act. Time to kill is seconds per monster killed.

### Act 1

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 23:08 | 6.7 | 161 | 3.3s | 93% | 12/12 |
| Arcanist | 16:03 | 4.3 | 54 | 2.3s | 94% | 12/12 |
| Hunter | 20:34 | 12 | 174 | 2.9s | 93% | 12/12 |
| Necromancer | 19:54 | 3.3 | 63 | 2.8s | 93% | 12/12 |
| Forgewright | 20:09 | 9.7 | 131 | 2.8s | 94% | 12/12 |
| Hiveborn | 19:45 | 4.3 | 86 | 2.8s | 93% | 12/12 |

### Act 2

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 27:50 | 13 | 201 | 4.1s | 94% | 12/12 |
| Arcanist | 24:45 | 34 | 115 | 3.7s | 94% | 11/12 |
| Hunter | 20:24 | 9.7 | 188 | 3.0s | 95% | 12/12 |
| Necromancer | 16:11 | 5 | 45 | 2.4s | 95% | 12/12 |
| Forgewright | 20:36 | 7.7 | 135 | 3.0s | 95% | 12/12 |
| Hiveborn | 20:40 | 7 | 115 | 3.1s | 95% | 12/12 |

### Act 3

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 28:32 | 29 | 209 | 6.0s | 96% | 9/9 |
| Arcanist | 33:44 | 78 | 205 | 7.5s | 91% | 8/9 |
| Hunter | 23:39 | 27 | 233 | 5.0s | 96% | 9/9 |
| Necromancer | 14:04 | 11 | 38 | 3.0s | 96% | 9/9 |
| Forgewright | 20:48 | 7.3 | 129 | 4.4s | 96% | 9/9 |
| Hiveborn | 20:06 | 6 | 119 | 4.2s | 96% | 9/9 |

## By area

Each cell is time in the area / deaths / potions. A dagger marks a boss that survived at least one run.

| Area | Level in | Reaver | Arcanist | Hunter | Necromancer | Forgewright | Hiveborn |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Cinder Fields | 1 | 2:52 / 0.3 / 27 | 2:09 / 0.7 / 8.3 | 2:31 / 0 / 9 | 2:19 / 0.3 / 13 | 2:42 / 0 / 15 | 2:13 / 0 / 8.7 |
| Hollow Cave | 3.3 | 2:18 / 0.7 / 20 | 1:24 / 0.3 / 3.7 | 1:54 / 1.3 / 9.3 | 1:40 / 0.7 / 7.7 | 2:22 / 2 / 15 | 1:58 / 0.7 / 11 |
| Gloomwood | 5.3 | 2:50 / 0.7 / 7 | 2:22 / 0.3 / 4 | 2:34 / 0.3 / 12 | 2:35 / 0 / 5.3 | 2:42 / 0.3 / 14 | 2:18 / 0 / 3 |
| Sunken Chapel | 7.3 | 3:45 / 1 / 19 | 2:12 / 0.7 / 5 | 5:00 / 4.7 / 68 | 3:20 / 1 / 10 | 3:12 / 3.3 / 20 | 2:54 / 1 / 11 |
| Catacombs Level 1 | 10 | 2:55 / 0.3 / 21 | 1:30 / 0 / 3.3 | 2:42 / 2 / 29 | 2:55 / 0.3 / 13 | 2:38 / 2 / 19 | 2:48 / 1 / 15 |
| Catacombs Level 2 | 13 | 5:22 / 3 / 49 | 2:44 / 0 / 11 | 3:18 / 3 / 30 | 4:11 / 1 / 13 | 3:26 / 1.3 / 28 | 4:13 / 1.3 / 24 |
| The Hellforge | 17 | 3:06 / 0.7 / 18 | 3:42 / 2.3 / 19 | 2:34 / 0.3 / 16 | 2:54 / 0 / 1.7 | 3:07 / 0.7 / 20 | 3:21 / 0.3 / 13 |
| The Ashfall Road | 20 | 1:37 / 0 / 2 | 1:42 / 0 / 0.3 | 1:53 / 0 / 10 | 1:53 / 0 / 5 | 1:34 / 0 / 4.7 | 1:29 / 0 / 2.3 |
| Cistern of Whispers | 21 | 2:42 / 0 / 11 | 2:36 / 2 / 9 | 2:15 / 0.7 / 12 | 2:06 / 0 / 5.3 | 2:35 / 0 / 17 | 2:23 / 0 / 11 |
| The Glass Sea | 23 | 2:56 / 0 / 20 | 2:31 / 1.7 / 9 | 2:15 / 0.3 / 18 | 2:04 / 0.3 / 9 | 2:21 / 1.3 / 17 | 2:30 / 1 / 16 |
| Carrion Mesa | 25 | 3:06 / 0 / 24 | 2:19 / 2.3 / 9 | 2:07 / 1.3 / 21 | 1:46 / 1 / 6.7 | 2:56 / 1.3 / 26 | 2:53 / 0.7 / 20 |
| Buried Imhara: The Bazaar | 27 | 3:08 / 2.7 / 25 | 1:58 / 1 / 5.7 | 1:59 / 1 / 20 | 1:27 / 0 / 3.3 | 2:05 / 0.3 / 9.7 | 2:01 / 0 / 8 |
| Buried Imhara: Hall of Dials | 28 | 6:32 / 2 / 57 | 5:06 / 6.7 / 35 | 5:02 / 4 / 55 | 3:11 / 1 / 7.7 | 4:23 / 2.7 / 30 | 4:37 / 1.7 / 30 |
| The Noon Vault | 31 | 7:50 / 8.7 / 62 | 8:32 / 21 / 47 † | 4:52 / 2.3 / 53 | 3:43 / 2.7 / 7.7 | 4:41 / 2 / 32 | 4:48 / 3.7 / 27 |
| Rimefall Pass | 33 | 3:49 / 1 / 26 | 2:24 / 0.7 / 7 | 2:47 / 0.3 / 28 | 2:20 / 0 / 4.7 | 2:44 / 0.3 / 15 | 2:54 / 0 / 11 |
| The Drowned Mines | 35 | 8:16 / 10 / 55 | 9:38 / 22 / 57 † | 5:36 / 6.3 / 54 | 2:56 / 1 / 8 | 4:22 / 1.7 / 25 | 4:27 / 0.3 / 27 |
| The Bellfounders' Halls | 37 | 5:00 / 1 / 43 | 8:09 / 27 / 71 | 6:30 / 6.3 / 78 | 3:31 / 5 / 15 | 5:42 / 1.3 / 46 | 5:44 / 3 / 46 |
| The Cold Furnace | 40 | 4:03 / 7.7 / 32 | 3:50 / 9.3 / 23 | 3:10 / 4.3 / 30 | 2:14 / 2.3 / 4.7 | 3:20 / 1.7 / 18 | 2:40 / 1.3 / 11 |
| The Hellforge's Heart | 41 | 7:24 / 8.7 / 53 | 9:43 / 20 / 47 | 5:36 / 9.3 / 44 | 3:03 / 2.3 / 6.3 | 4:40 / 2.3 / 24 | 4:21 / 1.3 / 25 |
