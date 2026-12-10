# Hellforge balance report

Made by `npm run balance` from version 0.52.0: the playthrough bot (`tests/bot.ts`) plays every class through all three acts on Normal, on seeds 99, 7, 77, and the numbers below are averages over those runs.

The bot does not kite, never goes to town, hires no one and drinks a potion whenever it is hurt, so its numbers are not a player's. What they are good for is comparing the classes with each other, and comparing a change with the report before it. A class is flagged when it is out of line with the median of the classes.

To see what a change did, run it again and read the diff of this file.

## What stands out

### Likely problems

- **Arcanist, The Noon Vault**: boss survived 1 of 3 runs
- **Reaver, The Drowned Mines**: boss survived 1 of 3 runs
- **Arcanist, The Drowned Mines**: boss survived 1 of 3 runs
- **Reaver, The Bellfounders' Halls**: boss survived 1 of 3 runs
- **Reaver, The Hellforge's Heart**: boss survived 1 of 3 runs
- **Arcanist, The Hellforge's Heart**: boss survived 1 of 3 runs
- **Reaver, Act 2**: 28 deaths a run, against a median of 8
- **Arcanist, Act 2**: 41 deaths a run, against a median of 8
- **Reaver, Act 3**: 61 deaths a run, against a median of 15
- **Arcanist, Act 3**: 83 deaths a run, against a median of 15

### Worth a look

- Reaver, Buried Imhara: The Bazaar: 217s, against a median of 119s
- Reaver, Buried Imhara: Hall of Dials: 508s, against a median of 272s
- Reaver, The Noon Vault: 533s, against a median of 277s
- Arcanist, The Noon Vault: 535s, against a median of 277s
- Reaver, The Drowned Mines: 601s, against a median of 280s
- Arcanist, The Drowned Mines: 643s, against a median of 280s
- Reaver, The Bellfounders' Halls: 578s, against a median of 324s
- Reaver, The Cold Furnace: 320s, against a median of 177s
- Reaver, The Hellforge's Heart: 572s, against a median of 248s
- Arcanist, The Hellforge's Heart: 637s, against a median of 248s
- Reaver, Act 2: 287 potions a run, against a median of 122

## By act

Time, deaths and potions are totals for the act. Time to kill is seconds per monster killed.

### Act 1

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 23:01 | 8.3 | 159 | 3.3s | 93% | 12/12 |
| Arcanist | 16:23 | 5.3 | 57 | 2.3s | 94% | 12/12 |
| Hunter | 18:31 | 7.3 | 144 | 2.6s | 94% | 12/12 |
| Necromancer | 19:49 | 2.7 | 77 | 2.8s | 94% | 12/12 |
| Forgewright | 20:33 | 10 | 123 | 2.9s | 94% | 12/12 |
| Hiveborn | 20:17 | 6.7 | 74 | 2.9s | 94% | 12/12 |

### Act 2

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 33:31 | 28 | 287 | 5.0s | 94% | 12/12 |
| Arcanist | 25:48 | 41 | 131 | 3.9s | 94% | 11/12 |
| Hunter | 17:16 | 8.7 | 154 | 2.6s | 94% | 12/12 |
| Necromancer | 15:07 | 3.7 | 52 | 2.2s | 94% | 12/12 |
| Forgewright | 19:32 | 5.7 | 105 | 2.9s | 95% | 12/12 |
| Hiveborn | 20:21 | 7 | 114 | 3.0s | 95% | 12/12 |

### Act 3

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 38:48 | 61 | 273 | 8.6s | 90% | 6/9 |
| Arcanist | 36:59 | 83 | 207 | 8.1s | 92% | 7/9 |
| Hunter | 16:39 | 13 | 162 | 3.5s | 96% | 9/9 |
| Necromancer | 16:18 | 16 | 47 | 3.4s | 96% | 9/9 |
| Forgewright | 18:57 | 6.3 | 100 | 4.0s | 96% | 9/9 |
| Hiveborn | 20:47 | 10 | 121 | 4.4s | 96% | 9/9 |

## By area

Each cell is time in the area / deaths / potions. A dagger marks a boss that survived at least one run.

| Area | Level in | Reaver | Arcanist | Hunter | Necromancer | Forgewright | Hiveborn |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Cinder Fields | 1 | 2:52 / 0.3 / 26 | 2:09 / 0.7 / 8.3 | 2:36 / 0 / 10 | 2:19 / 0.3 / 13 | 2:40 / 0 / 15 | 2:19 / 0 / 8 |
| Hollow Cave | 3.2 | 2:29 / 1.3 / 19 | 1:23 / 0.3 / 3.3 | 1:47 / 0.7 / 8.7 | 1:46 / 0.3 / 9.7 | 2:18 / 2.3 / 12 | 1:56 / 1 / 7.7 |
| Gloomwood | 5.4 | 2:48 / 0 / 4 | 2:18 / 0 / 3.3 | 2:33 / 0.7 / 8.3 | 2:22 / 0 / 9 | 2:46 / 0 / 6.7 | 2:41 / 0.3 / 4.7 |
| Sunken Chapel | 7.3 | 3:38 / 1 / 18 | 2:17 / 0.7 / 7.7 | 3:49 / 2.3 / 40 | 3:09 / 0 / 14 | 3:33 / 3.3 / 22 | 2:54 / 1 / 11 |
| Catacombs Level 1 | 10 | 2:45 / 1.3 / 15 | 1:39 / 0 / 3.3 | 2:12 / 0.7 / 24 | 3:08 / 1.3 / 18 | 2:49 / 3 / 24 | 2:43 / 1.3 / 16 |
| Catacombs Level 2 | 13 | 4:38 / 2.3 / 51 | 2:35 / 0.3 / 9.7 | 3:09 / 2.7 / 33 | 3:55 / 0.7 / 9 | 3:29 / 1.7 / 27 | 4:13 / 2.3 / 21 |
| The Hellforge | 17 | 3:52 / 2 / 26 | 4:02 / 3.3 / 21 | 2:25 / 0.3 / 21 | 3:09 / 0 / 4.7 | 2:59 / 0 / 16 | 3:31 / 0.7 / 6.7 |
| The Ashfall Road | 20 | 1:47 / 0 / 4 | 1:48 / 0 / 0.7 | 1:39 / 0 / 12 | 1:48 / 0 / 5.3 | 1:29 / 0 / 3.3 | 1:33 / 0 / 1.3 |
| Cistern of Whispers | 21 | 3:07 / 0 / 24 | 2:59 / 3 / 11 | 2:41 / 3 / 13 | 1:38 / 0.3 / 5 | 2:10 / 0 / 9.3 | 2:14 / 0 / 9.7 |
| The Glass Sea | 23 | 3:57 / 1.7 / 36 | 2:42 / 3 / 9.7 | 2:00 / 0.3 / 19 | 1:57 / 0 / 8 | 2:34 / 1 / 17 | 2:50 / 2.3 / 16 |
| Carrion Mesa | 25 | 3:42 / 3.3 / 37 | 2:15 / 1.7 / 10 | 1:37 / 0.7 / 16 | 1:33 / 0.7 / 5.3 | 2:19 / 1 / 15 | 2:29 / 0 / 20 |
| Buried Imhara: The Bazaar | 27 | 3:37 / 3 / 31 | 2:06 / 3.3 / 9.3 | 1:50 / 1 / 15 | 1:39 / 0 / 6.3 | 2:03 / 0 / 10 | 1:55 / 0.3 / 6.7 |
| Buried Imhara: Hall of Dials | 28 | 8:28 / 11 / 85 | 5:03 / 7.7 / 35 | 3:28 / 1.3 / 38 | 3:00 / 0.3 / 11 | 4:08 / 1.7 / 20 | 4:56 / 2.3 / 33 |
| The Noon Vault | 31 | 8:53 / 8.7 / 70 | 8:55 / 22 / 55 † | 4:02 / 2.3 / 42 | 3:33 / 2.3 / 12 | 4:49 / 2 / 29 | 4:24 / 2 / 27 |
| Rimefall Pass | 33 | 4:18 / 2 / 29 | 2:37 / 0.7 / 5 | 2:29 / 0.3 / 24 | 2:25 / 0.3 / 6.3 | 2:24 / 0.7 / 8.3 | 3:03 / 1 / 15 |
| The Drowned Mines | 35 | 10:01 / 14 / 64 † | 10:43 / 26 / 57 † | 3:58 / 4 / 37 | 2:58 / 1.3 / 9 | 4:29 / 2 / 24 | 4:51 / 1.3 / 29 |
| The Bellfounders' Halls | 37 | 9:38 / 12 / 61 † | 8:54 / 22 / 76 | 4:18 / 2.3 / 51 | 4:45 / 5.3 / 17 | 5:12 / 1.7 / 36 | 5:35 / 2.7 / 45 |
| The Cold Furnace | 40 | 5:20 / 7.3 / 51 | 4:07 / 8.3 / 20 | 2:04 / 1.7 / 18 | 2:15 / 3.3 / 6.7 | 2:56 / 1 / 13 | 2:58 / 2.3 / 11 |
| The Hellforge's Heart | 41 | 9:32 / 26 / 68 † | 10:37 / 26 / 50 † | 3:51 / 5 / 31 | 3:54 / 5.3 / 8 | 3:57 / 1 / 19 | 4:19 / 2.7 / 22 |
