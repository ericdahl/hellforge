# Hellforge balance report

Made by `npm run balance` from version 0.38.0: the playthrough bot (`tests/bot.ts`) plays every class through all three acts on Normal, on seeds 99, 7, 77, and the numbers below are averages over those runs.

The bot does not kite, never goes to town, hires no one and drinks a potion whenever it is hurt, so its numbers are not a player's. What they are good for is comparing the classes with each other, and comparing a change with the report before it. A class is flagged when it is out of line with the median of the classes.

To see what a change did, run it again and read the diff of this file.

## What stands out

### Likely problems

- **Arcanist, The Noon Vault**: boss survived 1 of 3 runs
- **Arcanist, The Drowned Mines**: boss survived 2 of 3 runs
- **Arcanist, The Bellfounders' Halls**: boss survived 2 of 3 runs
- **Arcanist, The Hellforge's Heart**: boss survived 1 of 3 runs
- **Reaver, Act 2**: 24 deaths a run, against a median of 11
- **Arcanist, Act 2**: 97 deaths a run, against a median of 11
- **Reaver, Act 3**: 45 deaths a run, against a median of 19
- **Arcanist, Act 3**: 172 deaths a run, against a median of 19

### Worth a look

- Arcanist, Cistern of Whispers: 334s, against a median of 149s
- Arcanist, Buried Imhara: Hall of Dials: 517s, against a median of 288s
- Arcanist, The Noon Vault: 617s, against a median of 336s
- Reaver, The Drowned Mines: 573s, against a median of 313s
- Arcanist, The Drowned Mines: 780s, against a median of 313s
- Arcanist, The Bellfounders' Halls: 791s, against a median of 345s
- Reaver, The Hellforge's Heart: 553s, against a median of 298s
- Arcanist, The Hellforge's Heart: 743s, against a median of 298s
- Necromancer, Act 2: 2 deaths a run, against a median of 11: much safer than the rest
- Forgewright, Act 3: 4 deaths a run, against a median of 19: much safer than the rest

## By act

Time, deaths and potions are totals for the act. Time to kill is seconds per monster killed.

### Act 1

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 25:37 | 17 | 239 | 3.6s | 93% | 12/12 |
| Arcanist | 18:58 | 15 | 80 | 2.7s | 94% | 12/12 |
| Hunter | 19:29 | 12 | 202 | 2.7s | 94% | 12/12 |
| Necromancer | 20:34 | 6.7 | 91 | 2.9s | 94% | 12/12 |
| Forgewright | 22:37 | 16 | 162 | 3.2s | 93% | 12/12 |
| Hiveborn | 20:44 | 15 | 120 | 2.9s | 93% | 12/12 |

### Act 2

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 32:58 | 24 | 224 | 4.9s | 94% | 12/12 |
| Arcanist | 35:38 | 97 | 192 | 5.5s | 91% | 11/12 |
| Hunter | 20:60 | 14 | 232 | 3.1s | 95% | 12/12 |
| Necromancer | 14:49 | 2.3 | 46 | 2.2s | 95% | 12/12 |
| Forgewright | 22:50 | 6.3 | 97 | 3.4s | 95% | 12/12 |
| Hiveborn | 21:30 | 8 | 128 | 3.2s | 95% | 12/12 |

### Act 3

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 33:43 | 45 | 241 | 7.1s | 96% | 9/9 |
| Arcanist | 47:29 | 172 | 239 | 11.2s | 84% | 4/9 |
| Hunter | 21:36 | 25 | 251 | 4.5s | 96% | 9/9 |
| Necromancer | 15:20 | 12 | 50 | 3.2s | 96% | 9/9 |
| Forgewright | 22:01 | 4.3 | 86 | 4.6s | 96% | 9/9 |
| Hiveborn | 20:01 | 12 | 131 | 4.2s | 96% | 9/9 |

## By area

Each cell is time in the area / deaths / potions. A dagger marks a boss that survived at least one run.

| Area | Level in | Reaver | Arcanist | Hunter | Necromancer | Forgewright | Hiveborn |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Cinder Fields | 1 | 2:57 / 0.3 / 30 | 2:12 / 0.7 / 11 | 2:31 / 0 / 14 | 2:19 / 0.3 / 16 | 2:43 / 0.3 / 19 | 2:13 / 0 / 13 |
| Hollow Cave | 3.1 | 2:31 / 1.3 / 27 | 1:29 / 0.3 / 5 | 1:59 / 1 / 15 | 1:41 / 0.7 / 9.7 | 2:28 / 2 / 17 | 1:52 / 0.7 / 13 |
| Gloomwood | 5.3 | 3:01 / 0.3 / 13 | 2:26 / 0.3 / 4 | 2:11 / 0 / 12 | 2:30 / 0.3 / 9.7 | 3:22 / 0.7 / 18 | 2:20 / 0 / 3 |
| Sunken Chapel | 7.3 | 3:51 / 2.7 / 27 | 2:54 / 1.7 / 13 | 4:10 / 5.7 / 65 | 3:15 / 0.3 / 16 | 3:57 / 5 / 31 | 2:54 / 1 / 13 |
| Catacombs Level 1 | 10 | 3:23 / 4 / 33 | 2:01 / 1.3 / 11 | 2:20 / 1.7 / 29 | 2:55 / 0.3 / 18 | 2:52 / 4.7 / 25 | 2:51 / 2.7 / 21 |
| Catacombs Level 2 | 12 | 6:11 / 7.7 / 76 | 3:16 / 2.7 / 14 | 3:34 / 3.7 / 44 | 5:09 / 4.7 / 20 | 3:55 / 2.3 / 33 | 5:04 / 9.7 / 44 |
| The Hellforge | 17 | 3:42 / 1 / 34 | 4:40 / 7.7 / 22 | 2:42 / 0 / 24 | 2:45 / 0 / 2 | 3:19 / 1 / 20 | 3:30 / 1 / 12 |
| The Ashfall Road | 20 | 1:48 / 0 / 4 | 1:50 / 0 / 1.3 | 1:48 / 0 / 17 | 1:51 / 0 / 6 | 1:43 / 0 / 5 | 1:36 / 0 / 4 |
| Cistern of Whispers | 21 | 3:58 / 2 / 27 | 5:34 / 13 / 28 | 2:12 / 1 / 16 | 1:55 / 0.3 / 5.7 | 2:28 / 0 / 14 | 2:30 / 0 / 13 |
| The Glass Sea | 23 | 3:31 / 0 / 30 | 3:26 / 5.3 / 12 | 2:13 / 0.3 / 23 | 2:04 / 0 / 8.7 | 2:48 / 0.3 / 14 | 2:45 / 1 / 18 |
| Carrion Mesa | 25 | 4:27 / 1.7 / 32 | 3:24 / 8 / 18 | 2:15 / 0.7 / 26 | 1:42 / 0.3 / 6 | 3:21 / 1 / 20 | 2:56 / 1.7 / 20 |
| Buried Imhara: The Bazaar | 27 | 3:13 / 1 / 24 | 2:31 / 3.7 / 14 | 1:54 / 0.7 / 21 | 1:33 / 0.3 / 4.3 | 2:19 / 0 / 4 | 2:10 / 0 / 12 |
| Buried Imhara: Hall of Dials | 28 | 7:46 / 8.3 / 60 | 8:37 / 31 / 59 | 4:45 / 3.7 / 61 | 2:59 / 1 / 8.7 | 4:51 / 2.7 / 19 | 4:45 / 1.7 / 31 |
| The Noon Vault | 31 | 8:16 / 11 / 48 | 10:17 / 36 / 60 † | 5:53 / 7.3 / 68 | 2:45 / 0.3 / 7 | 5:19 / 2.3 / 21 | 4:49 / 3.7 / 30 |
| Rimefall Pass | 33 | 4:05 / 2 / 28 | 3:40 / 4.3 / 12 | 2:53 / 0 / 37 | 2:32 / 0.7 / 8 | 2:54 / 0 / 5.7 | 2:47 / 1 / 13 |
| The Drowned Mines | 35 | 9:33 / 18 / 63 | 13:00 / 37 / 57 † | 5:26 / 9.3 / 58 | 2:45 / 0.3 / 6.7 | 4:51 / 1.7 / 18 | 4:59 / 3.7 / 35 |
| The Bellfounders' Halls | 37 | 6:56 / 8 / 58 | 13:11 / 58 / 78 † | 5:14 / 3.7 / 77 | 4:20 / 4.7 / 14 | 5:51 / 1.3 / 29 | 5:39 / 4.3 / 49 |
| The Cold Furnace | 40 | 3:56 / 3.3 / 30 | 5:15 / 24 / 35 | 2:46 / 2.7 / 32 | 2:21 / 2.7 / 10 | 3:44 / 0.7 / 14 | 2:22 / 0.3 / 9.7 |
| The Hellforge's Heart | 41 | 9:13 / 14 / 63 | 12:23 / 49 / 57 † | 5:16 / 9 / 46 | 3:22 / 4 / 11 | 4:41 / 0.7 / 19 | 4:14 / 2.3 / 24 |
