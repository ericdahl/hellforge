# Hellforge balance report

Made by `npm run balance` from version 0.56.0: the playthrough bot (`tests/bot.ts`) plays every class through all three acts on Normal, on seeds 99, 7, 77, and the numbers below are averages over those runs.

The bot does not kite, never goes to town, hires no one and drinks a potion whenever it is hurt, so its numbers are not a player's. What they are good for is comparing the classes with each other, and comparing a change with the report before it. A class is flagged when it is out of line with the median of the classes.

To see what a change did, run it again and read the diff of this file.

## What stands out

### Likely problems

- **Reaver, The Noon Vault**: boss survived 1 of 3 runs
- **Arcanist, The Noon Vault**: boss survived 1 of 3 runs
- **Arcanist, The Drowned Mines**: boss survived 1 of 3 runs
- **Arcanist, The Hellforge's Heart**: boss survived 1 of 3 runs
- **Hiveborn, Act 1**: 17 deaths a run, against a median of 6
- **Reaver, Act 2**: 36 deaths a run, against a median of 7
- **Arcanist, Act 2**: 36 deaths a run, against a median of 7
- **Reaver, Act 3**: 85 deaths a run, against a median of 14
- **Arcanist, Act 3**: 111 deaths a run, against a median of 14

### Worth a look

- Reaver, Carrion Mesa: 239s, against a median of 130s
- Reaver, Buried Imhara: The Bazaar: 214s, against a median of 116s
- Reaver, Buried Imhara: Hall of Dials: 514s, against a median of 287s
- Reaver, The Noon Vault: 551s, against a median of 312s
- Reaver, Rimefall Pass: 283s, against a median of 162s
- Reaver, The Drowned Mines: 605s, against a median of 303s
- Arcanist, The Drowned Mines: 626s, against a median of 303s
- Arcanist, The Bellfounders' Halls: 629s, against a median of 348s
- Reaver, The Cold Furnace: 345s, against a median of 178s
- Reaver, The Hellforge's Heart: 719s, against a median of 290s
- Arcanist, The Hellforge's Heart: 667s, against a median of 290s
- Reaver, Act 2: 241 potions a run, against a median of 120
- Reaver, Act 3: 339 potions a run, against a median of 160

## By act

Time, deaths and potions are totals for the act. Time to kill is seconds per monster killed.

### Act 1

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 25:04 | 5.3 | 187 | 3.5s | 93% | 12/12 |
| Arcanist | 16:28 | 5.3 | 58 | 2.3s | 93% | 12/12 |
| Hunter | 20:04 | 9.3 | 191 | 2.8s | 94% | 12/12 |
| Necromancer | 20:21 | 4 | 80 | 2.9s | 94% | 12/12 |
| Forgewright | 19:35 | 7 | 87 | 2.8s | 94% | 12/12 |
| Hiveborn | 21:56 | 17 | 120 | 3.1s | 94% | 12/12 |

### Act 2

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 34:36 | 36 | 241 | 5.3s | 92% | 11/12 |
| Arcanist | 24:28 | 36 | 121 | 3.7s | 94% | 11/12 |
| Hunter | 18:26 | 8.7 | 197 | 2.7s | 94% | 12/12 |
| Necromancer | 15:31 | 3.3 | 42 | 2.3s | 94% | 12/12 |
| Forgewright | 23:49 | 6 | 119 | 3.5s | 95% | 12/12 |
| Hiveborn | 19:21 | 5 | 104 | 2.9s | 95% | 12/12 |

### Act 3

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 40:33 | 85 | 339 | 8.7s | 93% | 9/9 |
| Arcanist | 39:10 | 111 | 219 | 8.9s | 88% | 7/9 |
| Hunter | 19:23 | 19 | 209 | 4.1s | 95% | 9/9 |
| Necromancer | 14:06 | 8.7 | 39 | 3.0s | 95% | 9/9 |
| Forgewright | 22:37 | 6 | 111 | 4.7s | 96% | 9/9 |
| Hiveborn | 18:39 | 6.7 | 98 | 3.9s | 96% | 9/9 |

## By area

Each cell is time in the area / deaths / potions. A dagger marks a boss that survived at least one run.

| Area | Level in | Reaver | Arcanist | Hunter | Necromancer | Forgewright | Hiveborn |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Cinder Fields | 1 | 2:52 / 0.3 / 26 | 2:09 / 0.7 / 8.3 | 2:36 / 0 / 10 | 2:19 / 0.3 / 13 | 2:40 / 0 / 15 | 2:19 / 0 / 8 |
| Hollow Cave | 3.2 | 2:23 / 0.7 / 20 | 1:24 / 0.3 / 3 | 1:53 / 1 / 9.3 | 1:40 / 0.3 / 8.7 | 2:13 / 1.7 / 11 | 1:54 / 0.7 / 9.3 |
| Gloomwood | 5.3 | 2:45 / 0 / 7 | 2:16 / 0 / 3.7 | 2:28 / 0.7 / 11 | 2:29 / 0.3 / 6.3 | 2:32 / 0 / 4 | 2:35 / 0 / 3.3 |
| Sunken Chapel | 7.4 | 3:27 / 0.7 / 20 | 2:16 / 0 / 8 | 4:42 / 3.3 / 63 | 3:20 / 0.3 / 14 | 2:53 / 1 / 14 | 3:34 / 7.7 / 22 |
| Catacombs Level 1 | 10 | 3:43 / 1.7 / 27 | 1:39 / 0.3 / 5 | 2:29 / 1.7 / 32 | 3:10 / 1 / 18 | 2:42 / 2.7 / 16 | 2:39 / 0.7 / 19 |
| Catacombs Level 2 | 13 | 5:57 / 1.7 / 66 | 2:45 / 0.7 / 9 | 3:26 / 2.3 / 44 | 4:00 / 0.7 / 15 | 3:31 / 1.3 / 17 | 5:01 / 5.3 / 41 |
| The Hellforge | 17 | 3:56 / 0.3 / 20 | 3:58 / 3.3 / 21 | 2:30 / 0.3 / 23 | 3:22 / 1 / 4.3 | 3:06 / 0.3 / 9.7 | 3:53 / 2.7 / 18 |
| The Ashfall Road | 20 | 1:48 / 0 / 2 | 1:36 / 0 / 0.3 | 1:45 / 0 / 15 | 1:41 / 0 / 4 | 1:34 / 0 / 1.7 | 1:24 / 0 / 3.7 |
| Cistern of Whispers | 21 | 3:51 / 1 / 18 | 3:04 / 3.3 / 12 | 1:59 / 0.3 / 16 | 1:57 / 0.3 / 5 | 2:45 / 0 / 10 | 2:18 / 0 / 13 |
| The Glass Sea | 23 | 3:40 / 0.3 / 29 | 2:18 / 1.3 / 8.3 | 1:56 / 0 / 19 | 2:05 / 0.3 / 6.3 | 2:41 / 1 / 17 | 2:18 / 1 / 14 |
| Carrion Mesa | 25 | 3:59 / 1.3 / 30 | 2:09 / 1.7 / 11 | 1:53 / 0.3 / 21 | 1:41 / 0.3 / 6.3 | 3:23 / 1 / 28 | 2:11 / 0.7 / 15 |
| Buried Imhara: The Bazaar | 27 | 3:34 / 3.3 / 29 | 1:54 / 1.3 / 6.3 | 1:47 / 0.7 / 18 | 1:32 / 0 / 2.3 | 2:40 / 0.3 / 9.7 | 1:59 / 0 / 7 |
| Buried Imhara: Hall of Dials | 28 | 8:34 / 10 / 76 | 5:48 / 9 / 41 | 4:11 / 2.7 / 53 | 3:08 / 0.7 / 8 | 5:19 / 1.7 / 25 | 4:15 / 1.3 / 25 |
| The Noon Vault | 31 | 9:11 / 20 / 56 † | 7:39 / 19 / 42 † | 4:55 / 4.7 / 55 | 3:28 / 1.7 / 9.7 | 5:26 / 2 / 27 | 4:57 / 2 / 26 |
| Rimefall Pass | 33 | 4:43 / 4 / 35 | 2:39 / 1 / 8.7 | 2:44 / 0.3 / 34 | 2:18 / 0.3 / 5 | 3:09 / 0.3 / 13 | 2:33 / 0.7 / 11 |
| The Drowned Mines | 35 | 10:05 / 25 / 86 | 10:26 / 30 / 57 † | 5:02 / 6.7 / 45 | 2:31 / 0 / 7 | 5:04 / 1.3 / 20 | 4:08 / 1.7 / 20 |
| The Bellfounders' Halls | 37 | 8:01 / 11 / 75 | 10:29 / 38 / 77 | 4:30 / 2.3 / 64 | 4:37 / 6.3 / 16 | 5:57 / 1 / 38 | 5:39 / 2.7 / 38 |
| The Cold Furnace | 40 | 5:45 / 21 / 52 | 4:29 / 14 / 22 | 2:41 / 4 / 26 | 2:19 / 1 / 6.3 | 3:15 / 0.7 / 18 | 2:22 / 0 / 8.3 |
| The Hellforge's Heart | 41 | 11:59 / 23 / 91 | 11:07 / 28 / 54 † | 4:27 / 5.3 / 39 | 2:21 / 1 / 4.3 | 5:12 / 2.7 / 22 | 3:57 / 1.7 / 20 |
