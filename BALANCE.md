# Hellforge balance report

Made by `npm run balance` from version 0.29.0: the playthrough bot (`tests/bot.ts`) plays every class through all three acts on Normal, on seeds 99, 7, 77, and the numbers below are averages over those runs.

The bot does not kite, never goes to town, hires no one and drinks a potion whenever it is hurt, so its numbers are not a player's. What they are good for is comparing the classes with each other, and comparing a change with the report before it. A class is flagged when it is out of line with the median of the classes.

To see what a change did, run it again and read the diff of this file.

## What stands out

### Likely problems

- **Arcanist, The Hellforge**: boss survived 1 of 3 runs
- **Arcanist, Buried Imhara: Hall of Dials**: boss survived 1 of 3 runs
- **Arcanist, The Noon Vault**: boss survived 1 of 3 runs
- **Arcanist, The Drowned Mines**: boss survived 2 of 3 runs
- **Arcanist, The Bellfounders' Halls**: boss survived 2 of 3 runs
- **Arcanist, The Cold Furnace**: only 60% of the area cleared
- **Reaver, The Hellforge's Heart**: boss survived 1 of 3 runs
- **Arcanist, The Hellforge's Heart**: boss survived 2 of 3 runs
- **Arcanist, Act 2**: 111 deaths a run, against a median of 13
- **Arcanist, Act 3**: 162 deaths a run, against a median of 34

### Worth a look

- Reaver, Catacombs Level 2: 434s, against a median of 234s
- Arcanist, The Hellforge: 495s, against a median of 209s
- Arcanist, Cistern of Whispers: 298s, against a median of 152s
- Reaver, Carrion Mesa: 337s, against a median of 182s
- Reaver, Buried Imhara: Hall of Dials: 527s, against a median of 300s
- Arcanist, Buried Imhara: Hall of Dials: 691s, against a median of 300s
- Reaver, The Drowned Mines: 764s, against a median of 395s
- Arcanist, The Drowned Mines: 812s, against a median of 395s
- Arcanist, The Bellfounders' Halls: 782s, against a median of 405s
- Arcanist, The Cold Furnace: 445s, against a median of 252s
- Arcanist, The Hellforge's Heart: 744s, against a median of 395s
- Reaver, Act 1: 251 potions a run, against a median of 124
- Necromancer, Act 1: 2 deaths a run, against a median of 12: much safer than the rest
- Necromancer, Act 2: 1 deaths a run, against a median of 13: much safer than the rest
- Necromancer, Act 3: 7 deaths a run, against a median of 34: much safer than the rest
- Forgewright, Act 3: 5 deaths a run, against a median of 34: much safer than the rest

An area left mostly uncleared can mean the bot got stuck there rather than that the class is weak: check the time it spent.

## By act

Time, deaths and potions are totals for the act. Time to kill is seconds per monster killed.

### Act 1

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 27:46 | 19 | 251 | 3.9s | 93% | 12/12 |
| Arcanist | 21:41 | 12 | 98 | 3.2s | 90% | 11/12 |
| Hunter | 19:29 | 12 | 193 | 2.8s | 93% | 12/12 |
| Necromancer | 20:16 | 2.3 | 82 | 2.9s | 93% | 12/12 |
| Forgewright | 21:50 | 16 | 135 | 3.1s | 94% | 12/12 |
| Hiveborn | 19:52 | 5.7 | 113 | 2.8s | 93% | 12/12 |

### Act 2

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 35:56 | 16 | 313 | 5.4s | 94% | 12/12 |
| Arcanist | 38:12 | 111 | 203 | 6.1s | 88% | 10/12 |
| Hunter | 24:59 | 16 | 267 | 3.7s | 95% | 12/12 |
| Necromancer | 15:26 | 1.3 | 52 | 2.3s | 94% | 12/12 |
| Forgewright | 22:25 | 9.3 | 131 | 3.3s | 95% | 12/12 |
| Hiveborn | 20:00 | 7 | 134 | 3.0s | 95% | 12/12 |

### Act 3

| Class | Time | Deaths | Potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 41:54 | 61 | 301 | 8.8s | 95% | 8/9 |
| Arcanist | 50:18 | 162 | 306 | 12.5s | 81% | 3/9 |
| Hunter | 32:11 | 49 | 328 | 6.8s | 96% | 9/9 |
| Necromancer | 14:30 | 7.3 | 47 | 3.0s | 96% | 9/9 |
| Forgewright | 21:22 | 4.7 | 108 | 4.5s | 96% | 9/9 |
| Hiveborn | 23:31 | 20 | 174 | 4.9s | 96% | 9/9 |

## By area

Each cell is time in the area / deaths / potions. A dagger marks a boss that survived at least one run.

| Area | Level in | Reaver | Arcanist | Hunter | Necromancer | Forgewright | Hiveborn |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Cinder Fields | 1 | 2:57 / 0.3 / 30 | 2:12 / 0.7 / 11 | 2:31 / 0 / 14 | 2:19 / 0.3 / 16 | 2:43 / 0.3 / 19 | 2:13 / 0 / 13 |
| Hollow Cave | 3.1 | 2:30 / 1 / 22 | 1:27 / 0.3 / 4.7 | 1:58 / 1 / 13 | 1:47 / 0.7 / 11 | 2:32 / 2 / 19 | 1:47 / 0 / 13 |
| Gloomwood | 5.3 | 2:51 / 0.3 / 10 | 2:23 / 0.3 / 4 | 2:19 / 0 / 14 | 2:23 / 0 / 8.3 | 2:43 / 0 / 11 | 2:15 / 0 / 6.7 |
| Sunken Chapel | 7.3 | 4:02 / 4.3 / 26 | 2:26 / 1 / 9 | 3:57 / 4.7 / 59 | 3:20 / 1 / 16 | 3:58 / 6 / 25 | 2:58 / 2.7 / 17 |
| Catacombs Level 1 | 10 | 3:43 / 3.3 / 34 | 1:48 / 0.3 / 6.3 | 2:26 / 2 / 29 | 2:45 / 0.3 / 13 | 3:01 / 5 / 19 | 2:43 / 0.7 / 15 |
| Catacombs Level 2 | 12 | 7:14 / 9.3 / 87 | 3:10 / 2.3 / 15 | 3:24 / 3 / 37 | 4:15 / 0 / 15 | 3:33 / 2 / 19 | 4:27 / 1.7 / 31 |
| The Hellforge | 17 | 4:29 / 0.3 / 42 | 8:15 / 7 / 48 † | 2:53 / 1.3 / 28 | 3:28 / 0 / 4.3 | 3:20 / 0.7 / 24 | 3:30 / 0.7 / 17 |
| The Ashfall Road | 20 | 2:11 / 0 / 9.7 | 1:57 / 0 / 3 | 1:47 / 0 / 14 | 1:54 / 0 / 6.7 | 1:32 / 0 / 4 | 1:33 / 0 / 4.3 |
| Cistern of Whispers | 21 | 3:58 / 0 / 41 | 4:58 / 8.7 / 22 | 2:49 / 1.7 / 22 | 1:53 / 0 / 3.7 | 2:16 / 0.3 / 13 | 2:15 / 0 / 14 |
| The Glass Sea | 23 | 4:08 / 1 / 35 | 3:27 / 5.3 / 17 | 3:04 / 1.7 / 34 | 2:01 / 0 / 9.3 | 3:02 / 1.3 / 19 | 2:43 / 0.7 / 20 |
| Carrion Mesa | 25 | 5:37 / 3.3 / 60 | 3:26 / 11 / 17 | 3:02 / 1 / 37 | 1:53 / 0 / 8.3 | 3:02 / 2.3 / 21 | 2:21 / 0.3 / 18 |
| Buried Imhara: The Bazaar | 27 | 3:39 / 1.7 / 31 | 2:53 / 10 / 18 | 2:12 / 1 / 22 | 1:37 / 0 / 5 | 2:13 / 0 / 6.7 | 2:00 / 0.3 / 9.7 |
| Buried Imhara: Hall of Dials | 28 | 8:47 / 7.3 / 76 | 11:31 / 42 / 65 † | 5:11 / 3.7 / 63 | 3:11 / 1 / 9 | 4:49 / 3 / 31 | 4:13 / 2.3 / 31 |
| The Noon Vault | 31 | 7:37 / 2.3 / 60 | 10:00 / 34 / 61 † | 6:54 / 7 / 75 | 2:57 / 0.3 / 9.7 | 5:31 / 2.3 / 36 | 4:55 / 3.3 / 37 |
| Rimefall Pass | 33 | 4:30 / 0.3 / 27 | 3:55 / 8.3 / 16 | 3:34 / 2.7 / 33 | 2:27 / 0.3 / 6.7 | 2:50 / 0 / 12 | 2:59 / 0.7 / 19 |
| The Drowned Mines | 35 | 12:44 / 29 / 91 | 13:32 / 49 / 74 † | 7:57 / 17 / 76 | 2:50 / 0.7 / 8.7 | 4:55 / 1 / 27 | 5:12 / 5 / 43 |
| The Bellfounders' Halls | 37 | 8:32 / 6.3 / 60 | 13:02 / 53 / 78 † | 7:30 / 13 / 101 | 3:19 / 0.7 / 15 | 5:55 / 2.3 / 35 | 5:60 / 5.3 / 53 |
| The Cold Furnace | 40 | 4:49 / 2.3 / 38 | 7:25 / 6.7 / 75 | 6:11 / 5.3 / 63 | 2:24 / 1.3 / 6.3 | 3:34 / 0.7 / 15 | 3:10 / 2.3 / 16 |
| The Hellforge's Heart | 41 | 11:18 / 23 / 84 † | 12:24 / 45 / 62 † | 6:59 / 12 / 55 | 3:30 / 4.3 / 10 | 4:08 / 0.7 / 19 | 6:11 / 6.3 / 43 |
