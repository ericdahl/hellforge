# Hellforge balance report

Made by `npm run balance` from version 0.113.0: the playthrough bot (`tests/bot.ts`) plays every class through all three acts on Normal, on seeds 99, 7, 77, and the numbers below are averages over those runs.

The bot does not kite (a Hunter only rolls away from what reaches it), never goes to town, hires no one and drinks a life potion whenever it is hurt and a mana potion whenever it runs low, so its numbers are not a player's. What they are good for is comparing the classes with each other, and comparing a change with the report before it. A class is flagged when it is out of line with the median of the classes.

To see what a change did, run it again and read the diff of this file.

## What stands out

### Worth a look

- Reaver, Act 1: 106 mana potions a run, against a median of 46
- Hunter, Act 1: 98 mana potions a run, against a median of 46
- Reaver, Act 2: 57 life potions a run, against a median of 22

## By act

Time, deaths and potions are totals for the act. Time to kill is seconds per monster killed.

### Act 1

| Class | Time | Deaths | Life potions | Mana potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 21:32 | 5.3 | 56 | 106 | 3.2s | 94% | 12/12 |
| Arcanist | 14:40 | 3.7 | 24 | 28 | 2.2s | 94% | 12/12 |
| Hunter | 19:17 | 1 | 33 | 98 | 2.8s | 94% | 12/12 |
| Necromancer | 17:35 | 1 | 9.3 | 44 | 2.6s | 93% | 12/12 |
| Forgewright | 20:10 | 7.7 | 68 | 47 | 3.0s | 94% | 12/12 |
| Hiveborn | 19:33 | 6.7 | 48 | 33 | 2.9s | 94% | 12/12 |

### Act 2

| Class | Time | Deaths | Life potions | Mana potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 19:04 | 4 | 57 | 50 | 2.8s | 94% | 12/12 |
| Arcanist | 10:38 | 1 | 8.7 | 18 | 1.6s | 95% | 12/12 |
| Hunter | 18:17 | 2.3 | 31 | 52 | 2.7s | 95% | 12/12 |
| Necromancer | 13:05 | 0 | 4 | 28 | 1.9s | 95% | 12/12 |
| Forgewright | 18:51 | 3.3 | 29 | 59 | 2.8s | 94% | 12/12 |
| Hiveborn | 17:16 | 3 | 15 | 37 | 2.6s | 95% | 12/12 |

### Act 3

| Class | Time | Deaths | Life potions | Mana potions | Time to kill | Cleared | Bosses killed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Reaver | 11:19 | 0.7 | 18 | 2 | 2.4s | 96% | 9/9 |
| Arcanist | 9:18 | 1 | 9.7 | 25 | 2.0s | 97% | 9/9 |
| Hunter | 13:24 | 1.3 | 23 | 32 | 2.9s | 96% | 9/9 |
| Necromancer | 11:30 | 0 | 3.7 | 20 | 2.5s | 96% | 9/9 |
| Forgewright | 14:21 | 3.7 | 14 | 26 | 3.1s | 96% | 9/9 |
| Hiveborn | 10:54 | 0 | 1 | 13 | 2.3s | 96% | 9/9 |

## By area

Each cell is time in the area / deaths / life potions + mana potions. A dagger marks a boss that survived at least one run.

| Area | Level in | Reaver | Arcanist | Hunter | Necromancer | Forgewright | Hiveborn |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Cinder Fields | 1 | 2:30 / 0 / 0.3 + 22 | 1:56 / 0.3 / 0 + 7.7 | 2:10 / 0 / 0 + 6 | 2:10 / 0 / 0.3 + 12 | 2:43 / 0 / 5 + 8.7 | 2:04 / 0 / 0.3 + 7.3 |
| Hollow Cave | 3 | 2:35 / 1.3 / 7 + 23 | 1:22 / 0 / 2.7 + 1.7 | 1:52 / 0.3 / 1.3 + 4.3 | 1:52 / 1 / 2.7 + 8.3 | 2:37 / 2 / 13 + 6 | 1:56 / 1 / 6 + 6 |
| Gloomwood | 5.3 | 2:58 / 0.3 / 1.3 + 8.3 | 2:05 / 0 / 0.3 + 1 | 2:15 / 0 / 0 + 7.7 | 2:14 / 0 / 0.3 + 4 | 2:39 / 0 / 4 + 4.3 | 2:30 / 0 / 1 + 0.7 |
| Sunken Chapel | 7.1 | 3:36 / 1 / 9.3 + 5.7 | 2:06 / 0.3 / 4.3 + 2 | 4:50 / 0.7 / 19 + 31 | 3:04 / 0 / 2 + 6.7 | 3:56 / 2.7 / 22 + 6.7 | 3:06 / 1.7 / 13 + 4 |
| Catacombs Level 1 | 10 | 2:49 / 0.7 / 12 + 8 | 1:34 / 0.3 / 1.3 + 0.3 | 2:28 / 0 / 4.7 + 14 | 2:36 / 0 / 3.3 + 5.3 | 2:45 / 1.7 / 14 + 1.3 | 2:37 / 1 / 12 + 3.3 |
| Catacombs Level 2 | 13 | 3:36 / 1.3 / 17 + 27 | 1:52 / 0 / 2.3 + 1.7 | 2:45 / 0 / 6 + 20 | 2:44 / 0 / 0.3 + 5.3 | 2:24 / 1 / 4 + 9.3 | 3:04 / 2.3 / 11 + 6.3 |
| The Hellforge | 16 | 3:28 / 0.7 / 8.7 + 13 | 3:45 / 2.7 / 13 + 13 | 2:56 / 0 / 2.3 + 15 | 2:56 / 0 / 0.3 + 2.3 | 3:06 / 0.3 / 5.3 + 11 | 4:16 / 0.7 / 4.7 + 5.7 |
| The Ashfall Road | 20 | 1:28 / 0 / 0.7 + 4 | 1:24 / 0 / 0 + 1.7 | 1:50 / 0 / 0 + 7 | 1:30 / 0 / 0 + 3 | 1:37 / 0 / 0.7 + 2.7 | 1:39 / 0 / 0 + 4.7 |
| Cistern of Whispers | 21 | 2:45 / 0 / 6.3 + 12 | 1:26 / 0 / 0.3 + 1.3 | 2:18 / 0 / 0.3 + 8.3 | 1:40 / 0 / 0.7 + 3 | 2:27 / 0.3 / 1 + 8 | 2:24 / 0 / 0 + 5.3 |
| The Glass Sea | 23 | 2:44 / 0 / 11 + 7.7 | 1:30 / 0.3 / 1 + 2 | 2:05 / 0 / 0.3 + 6.3 | 1:59 / 0 / 0 + 6.3 | 2:24 / 0.3 / 5 + 8 | 2:45 / 0.7 / 3.3 + 7.7 |
| Carrion Mesa | 25 | 2:49 / 3 / 10 + 8 | 1:03 / 0 / 1.3 + 2 | 2:26 / 0.7 / 4 + 5.7 | 1:28 / 0 / 1 + 4 | 2:32 / 1 / 8 + 9.3 | 2:09 / 1.3 / 4.3 + 7.7 |
| Buried Imhara: The Bazaar | 27 | 2:08 / 0 / 4.7 + 5 | 1:00 / 0 / 0.3 + 1.3 | 1:46 / 0 / 0.7 + 6.7 | 1:20 / 0 / 0 + 2.3 | 2:05 / 0 / 1.3 + 3.3 | 1:46 / 0 / 0.3 + 2.7 |
| Buried Imhara: Hall of Dials | 28 | 3:52 / 0.3 / 15 + 9.3 | 2:09 / 0.3 / 3.3 + 4.3 | 3:34 / 0 / 5.3 + 12 | 2:47 / 0 / 2 + 6 | 4:12 / 1.3 / 7.3 + 16 | 3:39 / 1 / 5.3 + 5.3 |
| The Noon Vault | 31 | 3:17 / 0.7 / 9 + 4.3 | 2:05 / 0.3 / 2.3 + 5.7 | 4:17 / 1.7 / 20 + 5.3 | 2:21 / 0 / 0.3 + 3.3 | 3:34 / 0.3 / 6 + 12 | 2:54 / 0 / 1.3 + 4 |
| Rimefall Pass | 33 | 2:06 / 0 / 5.7 + 0.3 | 1:37 / 0 / 0 + 4.7 | 2:19 / 0 / 1 + 8 | 2:05 / 0 / 0.7 + 4.3 | 2:00 / 0.3 / 1 + 3.7 | 1:51 / 0 / 0 + 0.7 |
| The Drowned Mines | 35 | 2:57 / 0.7 / 8.3 + 1.7 | 1:52 / 0 / 2 + 4 | 3:07 / 1 / 4.7 + 7 | 2:29 / 0 / 1.7 + 3.7 | 3:45 / 1 / 4 + 8 | 2:31 / 0 / 0.3 + 2.7 |
| The Bellfounders' Halls | 37 | 2:17 / 0 / 1.7 + 0 | 2:38 / 1 / 6.7 + 11 | 3:40 / 0.3 / 13 + 9.3 | 2:59 / 0 / 1 + 7 | 4:04 / 1.7 / 5.3 + 11 | 2:43 / 0 / 0.7 + 5.3 |
| The Cold Furnace | 40 | 1:24 / 0 / 0.7 + 0 | 1:00 / 0 / 0.3 + 0 | 1:33 / 0 / 0.3 + 2.3 | 1:39 / 0 / 0.3 + 0.7 | 1:41 / 0 / 1.3 + 1.7 | 1:33 / 0 / 0 + 0 |
| The Hellforge's Heart | 41 | 2:36 / 0 / 1.7 + 0 | 2:10 / 0 / 0.7 + 4.7 | 2:45 / 0 / 4 + 5.7 | 2:18 / 0 / 0 + 4.7 | 2:52 / 0.7 / 2 + 2.3 | 2:16 / 0 / 0 + 4 |
