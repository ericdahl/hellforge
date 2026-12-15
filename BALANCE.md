# Hellforge balance report

Made by `npm run balance` from version 0.111.0: the playthrough bot (`tests/bot.ts`) plays every class through all three acts on Normal, on seeds 99, 7, 77, and the numbers below are averages over those runs.

The bot does not kite (a Hunter only rolls away from what reaches it), never goes to town, hires no one and drinks a life potion whenever it is hurt and a mana potion whenever it runs low, so its numbers are not a player's. What they are good for is comparing the classes with each other, and comparing a change with the report before it. A class is flagged when it is out of line with the median of the classes.

To see what a change did, run it again and read the diff of this file.

## What stands out

### Worth a look

- Reaver, Act 1: 106 mana potions a run, against a median of 45
- Hunter, Act 1: 98 mana potions a run, against a median of 45
- Reaver, Act 2: 68 life potions a run, against a median of 24
- Reaver, Act 3: 39 life potions a run, against a median of 12
- Hunter, Act 3: 33 life potions a run, against a median of 12

## By act

Time, deaths and potions are totals for the act. Time to kill is seconds per monster killed.

### Act 1

| Class | Time | Deaths | Life potions | Mana potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 21:32 | 5.3 | 56 | 106 | 3.2s | 94% | 12/12 |
| Arcanist | 14:40 | 3.3 | 24 | 28 | 2.2s | 94% | 12/12 |
| Hunter | 19:17 | 1 | 33 | 98 | 2.8s | 94% | 12/12 |
| Necromancer | 19:05 | 3.7 | 18 | 42 | 2.8s | 94% | 12/12 |
| Forgewright | 20:10 | 7.7 | 68 | 47 | 3.0s | 94% | 12/12 |
| Hiveborn | 19:33 | 6.7 | 48 | 33 | 2.9s | 94% | 12/12 |

### Act 2

| Class | Time | Deaths | Life potions | Mana potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 19:13 | 4 | 68 | 56 | 2.8s | 94% | 12/12 |
| Arcanist | 10:52 | 1 | 8 | 20 | 1.6s | 95% | 12/12 |
| Hunter | 18:10 | 1.3 | 33 | 50 | 2.7s | 95% | 12/12 |
| Necromancer | 14:23 | 1 | 6.7 | 34 | 2.1s | 94% | 12/12 |
| Forgewright | 19:02 | 5 | 31 | 50 | 2.8s | 95% | 12/12 |
| Hiveborn | 16:58 | 2 | 18 | 49 | 2.5s | 95% | 12/12 |

### Act 3

| Class | Time | Deaths | Life potions | Mana potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 14:36 | 3 | 39 | 14 | 3.1s | 96% | 9/9 |
| Arcanist | 10:04 | 1 | 12 | 21 | 2.2s | 96% | 9/9 |
| Hunter | 14:08 | 1.7 | 33 | 37 | 3.0s | 96% | 9/9 |
| Necromancer | 11:35 | 0.7 | 5.7 | 19 | 2.5s | 96% | 9/9 |
| Forgewright | 13:45 | 2.7 | 13 | 41 | 3.0s | 96% | 9/9 |
| Hiveborn | 11:22 | 0 | 6 | 25 | 2.4s | 96% | 9/9 |

## By area

Each cell is time in the area / deaths / life potions + mana potions. A dagger marks a boss that survived at least one run.

| Area | Level in | Reaver | Arcanist | Hunter | Necromancer | Forgewright | Hiveborn |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Cinder Fields | 1 | 2:30 / 0 / 0.3 + 22 | 1:56 / 0.3 / 0 + 7.7 | 2:10 / 0 / 0 + 6 | 2:10 / 0 / 0.3 + 12 | 2:43 / 0 / 5 + 8.7 | 2:04 / 0 / 0.3 + 7.3 |
| Hollow Cave | 3 | 2:35 / 1.3 / 7 + 23 | 1:22 / 0 / 2.7 + 1.7 | 1:52 / 0.3 / 1.3 + 4.3 | 1:52 / 1 / 2.7 + 8.3 | 2:37 / 2 / 13 + 6 | 1:56 / 1 / 6 + 6 |
| Gloomwood | 5.3 | 2:58 / 0.3 / 1.3 + 8.3 | 2:05 / 0 / 0.3 + 1 | 2:15 / 0 / 0 + 7.7 | 2:18 / 0 / 0.7 + 4.3 | 2:39 / 0 / 4 + 4.3 | 2:30 / 0 / 1 + 0.7 |
| Sunken Chapel | 7.1 | 3:36 / 1 / 9.3 + 5.7 | 2:06 / 0.3 / 4.3 + 2 | 4:50 / 0.7 / 19 + 31 | 3:41 / 1.3 / 7.3 + 5.7 | 3:56 / 2.7 / 22 + 6.7 | 3:06 / 1.7 / 13 + 4 |
| Catacombs Level 1 | 10 | 2:49 / 0.7 / 12 + 8 | 1:34 / 0.3 / 1.3 + 0.3 | 2:28 / 0 / 4.7 + 14 | 2:53 / 0.3 / 4 + 5.3 | 2:45 / 1.7 / 14 + 1.3 | 2:37 / 1 / 12 + 3.3 |
| Catacombs Level 2 | 13 | 3:36 / 1.3 / 17 + 27 | 1:52 / 0 / 2.3 + 1.7 | 2:45 / 0 / 6 + 20 | 2:50 / 1 / 2.7 + 4.3 | 2:24 / 1 / 4 + 9.3 | 3:04 / 2.3 / 11 + 6.3 |
| The Hellforge | 16 | 3:28 / 0.7 / 8.7 + 13 | 3:44 / 2.3 / 13 + 14 | 2:56 / 0 / 2.3 + 15 | 3:21 / 0 / 0.3 + 2.3 | 3:06 / 0.3 / 5.3 + 11 | 4:16 / 0.7 / 4.7 + 5.7 |
| The Ashfall Road | 20 | 1:28 / 0 / 0.7 + 4 | 1:25 / 0 / 0 + 1.7 | 1:50 / 0 / 0 + 7 | 1:56 / 0 / 0 + 4.7 | 1:36 / 0 / 0.3 + 2.3 | 1:39 / 0 / 0 + 4.7 |
| Cistern of Whispers | 21 | 2:45 / 0 / 6.3 + 12 | 1:27 / 0 / 0.3 + 1.3 | 2:18 / 0 / 0.3 + 8.3 | 1:54 / 0 / 0.7 + 2.3 | 2:24 / 0 / 1 + 9.3 | 2:24 / 0 / 0 + 5.3 |
| The Glass Sea | 23 | 2:46 / 0 / 12 + 6.3 | 1:27 / 0 / 0.7 + 1.7 | 2:06 / 0 / 0.3 + 6.7 | 2:07 / 0 / 0.3 + 7 | 2:14 / 0.3 / 3 + 7.7 | 2:41 / 0.7 / 3.3 + 7.3 |
| Carrion Mesa | 25 | 2:45 / 2.3 / 11 + 7.7 | 1:09 / 0 / 0.7 + 2.3 | 2:20 / 0.7 / 5.3 + 5.7 | 1:39 / 0.7 / 2.7 + 3.7 | 2:45 / 0.7 / 11 + 12 | 2:15 / 0.7 / 5 + 8 |
| Buried Imhara: The Bazaar | 27 | 2:07 / 0 / 3.7 + 6.7 | 0:57 / 0 / 0 + 1.3 | 1:49 / 0 / 0.7 + 6.3 | 1:39 / 0 / 0 + 4 | 2:02 / 0 / 3.3 + 3.3 | 1:42 / 0 / 0 + 3 |
| Buried Imhara: Hall of Dials | 28 | 3:57 / 0.7 / 19 + 12 | 2:25 / 0.7 / 3.7 + 5.3 | 4:05 / 0 / 9 + 11 | 2:50 / 0.3 / 2.3 + 7 | 4:46 / 3.7 / 9.3 + 7.7 | 3:06 / 0.3 / 4 + 8.3 |
| The Noon Vault | 31 | 3:25 / 1 / 16 + 6.7 | 2:03 / 0.3 / 2.7 + 6 | 3:42 / 0.7 / 17 + 4.7 | 2:18 / 0 / 0.7 + 5.3 | 3:14 / 0.3 / 3 + 8 | 3:11 / 0.3 / 5.7 + 12 |
| Rimefall Pass | 33 | 2:12 / 0.3 / 5.7 + 2.3 | 1:41 / 0 / 0 + 4.3 | 2:15 / 0 / 1 + 5.3 | 2:25 / 0 / 1 + 5.3 | 2:07 / 0.3 / 3.3 + 4 | 1:53 / 0 / 1 + 4 |
| The Drowned Mines | 35 | 4:29 / 1.7 / 19 + 4.3 | 2:14 / 0.3 / 4.3 + 3.7 | 2:57 / 0.3 / 5.3 + 8.3 | 2:45 / 0.3 / 2.7 + 4 | 3:24 / 1 / 3.3 + 10 | 2:36 / 0 / 2.3 + 6.7 |
| The Bellfounders' Halls | 37 | 3:16 / 0.7 / 8.3 + 4 | 2:33 / 0.7 / 6.7 + 9.7 | 4:06 / 1 / 20 + 13 | 2:49 / 0.3 / 0.7 + 5.7 | 3:31 / 1 / 4.7 + 13 | 2:58 / 0 / 2 + 10 |
| The Cold Furnace | 40 | 1:43 / 0 / 2.7 + 0.7 | 1:15 / 0 / 0 + 0.3 | 1:33 / 0 / 0 + 3 | 1:24 / 0 / 0.3 + 0.7 | 1:46 / 0 / 0 + 3 | 1:34 / 0 / 0 + 1.3 |
| The Hellforge's Heart | 41 | 2:56 / 0.3 / 2.7 + 2.3 | 2:21 / 0 / 0.7 + 3.3 | 3:17 / 0.3 / 7 + 7.7 | 2:13 / 0 / 1 + 3 | 2:58 / 0.3 / 1.3 + 10 | 2:22 / 0 / 0.7 + 3 |
