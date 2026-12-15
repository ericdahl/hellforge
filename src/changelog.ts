/** Player-facing release notes, newest first. Shown from the version link on the title screen. */
export const CHANGELOG: { version: string; date: string; notes: string[] }[] = [
  {
    version: '0.114.0',
    date: '2026-12-15',
    notes: [
      'Hell now starts where Nightmare\'s Act 2 ends: its monsters begin at level 55 instead of 43, so the first act of Hell is no longer easier than the end of Nightmare.',
    ],
  },
  {
    version: '0.113.0',
    date: '2026-12-15',
    notes: [
      'Rares and magic items from deep in the game no longer roll the weakest tiers of their properties: a Hell rare rolls Savage, not Jagged. Tempering at the forge draws from the same pool.',
    ],
  },
  {
    version: '0.112.0',
    date: '2026-12-15',
    notes: [
      'The Necromancer\'s bone spells (Bone Shards, Bone Lance and Bone Storm) warm the ember a little each time they hit something in the cold.',
    ],
  },
  {
    version: '0.111.0',
    date: '2026-12-15',
    notes: [
      'The Hunter\'s Multishot and the Hiveborn\'s Volley cost less mana: 8 instead of 14 at rank 20.',
    ],
  },
  {
    version: '0.110.0',
    date: '2026-12-15',
    notes: [
      'Catacombs Level 2 is smaller, with fewer monster packs.',
    ],
  },
  {
    version: '0.109.0',
    date: '2026-12-15',
    notes: [
      'The Noon Vault and the Cold Furnace have new monster mixes instead of repeating the area before them, and the Cold Furnace has fewer packs.',
    ],
  },
  {
    version: '0.108.0',
    date: '2026-12-15',
    notes: [
      'In a Multishot fan, Drawn Shot now rides the middle arrow, the one that flies where you aim.',
      'While Drawn Shot is ready, the Hunter\'s bow hand glows violet.',
    ],
  },
  {
    version: '0.107.0',
    date: '2026-12-15',
    notes: [
      'Frost Nova hits about twice as hard and costs less mana.',
    ],
  },
  {
    version: '0.106.0',
    date: '2026-12-15',
    notes: [
      'War Cry\'s stun now stops at 2.5 seconds instead of growing without limit.',
    ],
  },
  {
    version: '0.105.0',
    date: '2026-12-15',
    notes: [
      'New buttons sell every spare magic item at once at any shop, the gambler included (she also gets Sell junk now), or salvage them all at the forge. Spare means not an upgrade and not a charm, forged, socketed or sealed. Each asks for a second press.',
    ],
  },
  {
    version: '0.104.0',
    date: '2026-12-15',
    notes: [
      'Each shop keeps the last 6 things you sold it, to buy back for what you got, until you leave town.',
      'Things you sell no longer show up in the blacksmith\'s wares.',
      'Selling a rare, set or unique item, a charm, or anything forged or socketed asks you to press again.',
    ],
  },
  {
    version: '0.103.0',
    date: '2026-12-15',
    notes: [
      'Uniques and set pieces found in Nightmare and Hell come on the Emberforged or Hellforged version of their base, with their properties grown to match.',
      'Act 1 set pieces no longer crowd out everything else deep in the game.',
    ],
  },
  {
    version: '0.102.0',
    date: '2026-12-15',
    notes: [
      'On a touch screen, a quick tap on the left side (the joystick\'s side) now attacks, picks up or opens what is under your finger.',
    ],
  },
  {
    version: '0.101.0',
    date: '2026-12-15',
    notes: [
      'The opening story has a How to Play button.',
      'How to Play now covers the training dummy, the nemesis, charms, deeds and the Collection, and the Underforge\'s boons.',
    ],
  },
  {
    version: '0.100.0',
    date: '2026-12-15',
    notes: [
      'When a monster kills you and becomes your nemesis, the death screen says where it waits and how much of your gold it holds.',
    ],
  },
  {
    version: '0.99.0',
    date: '2026-12-15',
    notes: [
      'A new ring, or a weapon for the Hiveborn\'s four hands, is now compared with the slot it would improve most (or an empty one), not always the left ring or first hand. Right-click equips it there.',
    ],
  },
  {
    version: '0.98.0',
    date: '2026-12-15',
    notes: [
      'The first spree ranks no longer flash a banner in the middle of the screen: the kill counter in the corner flares instead. Massacre and the ranks above it still get the full announcement.',
    ],
  },
  {
    version: '0.97.0',
    date: '2026-12-15',
    notes: [
      'Using a skill in town now tells you skills sleep there, and points you to the training dummy.',
      'Drinking from an empty potion pool says you have none of that kind left.',
      'Teleporting into a wall says there is nowhere to land, before any mana is spent.',
    ],
  },
  {
    version: '0.96.0',
    date: '2026-12-15',
    notes: [
      'Big announcements (deeds earned, your nemesis, areas purged, ambushes, sprees and bosses) now also go in the Message Log, so you can read them after they leave the screen.',
    ],
  },
  {
    version: '0.95.0',
    date: '2026-12-15',
    notes: [
      'Casting Mark of Frailty now sounds like a curse. It used to play the same blip as running out of mana, so a curse that landed sounded like one that failed.',
    ],
  },
  {
    version: '0.94.0',
    date: '2026-12-13',
    notes: [
      'Underforge boons: after each warden falls, choose one of three boons that last for the rest of that descent, such as more damage, faster attacks, life on every kill, or kills that burst into fire.',
      'Boons add up, to at most three of one kind. They only work in the Underforge and are listed on the character sheet. In the Daily Descent, everyone on the same day and floor is offered the same three.',
    ],
  },
  {
    version: '0.93.0',
    date: '2026-12-13',
    notes: [
      'Charms now work while they are in your backpack: their bonus counts as long as you carry them, and goes when you stash or sell them.',
      'Only one Grand Charm for each skill branch counts; any extra one says so in its tooltip. The character sheet lists what your charms add.',
    ],
  },
  {
    version: '0.92.0',
    date: '2026-12-13',
    notes: [
      'Charms drop: Small Charms, Large Charms and Grand Charms. They are always magic, with smaller properties than gear, and a Grand Charm can give +1 to one branch of the skill tree.',
      'In this version charms don\'t do anything yet; the next one makes them work while they are in your pack.',
    ],
  },
  {
    version: '0.91.0',
    date: '2026-12-13',
    notes: [
      'Every panel now works with a controller alone. The D-pad or left stick moves a blue outline between cells, A chooses, X does what a right-click does, B closes, and LB and RB switch between character, inventory and skills.',
      'The forge, the volume sliders and the death, story and victory screens answer the pad too.',
    ],
  },
  {
    version: '0.90.0',
    date: '2026-12-13',
    notes: [
      'With a controller, A picks up or uses what lies within reach when nothing is fighting nearby: items first, then chests and shrines, people, and exits last. The button on screen shows what it will pick.',
      'The right stick aims your skills. A reticle shows where they will go, and it locks onto a monster near the line.',
    ],
  },
  {
    version: '0.89.0',
    date: '2026-12-13',
    notes: [
      'You can play with a game controller. The left stick walks, A, X, Y and B use your four skills on the nearest enemy, LB dodges, RB opens a Town Portal and the triggers drink potions.',
      'The D-pad opens the inventory, character and skills panels and shows item labels. The hotbar shows the pad\'s buttons while you use one, and How to Play lists them.',
    ],
  },
  {
    version: '0.88.0',
    date: '2026-12-13',
    notes: [
      'A boss\'s heaviest blows (charges, burrow strikes, and what it brings down from the air) now crack the pillars of its hall, and a second blow shatters one into rubble you can walk and shoot across.',
      'A shattering pillar hurts whatever stands next to it, the boss included, so baiting a charge into one pays. The pillars stand again if the fight starts over.',
    ],
  },
  {
    version: '0.87.0',
    date: '2026-12-13',
    notes: [
      'Deeds: twelve goals listed on the character sheet, such as finishing a boss in its hall without a potion, making the Brass Wyrm yield, or wearing a whole set at once.',
      'Each is earned once per hero, announced across the screen, and pays gold or Cinders.',
    ],
  },
  {
    version: '0.86.0',
    date: '2026-12-13',
    notes: [
      'Four hands, one bow: a Hiveborn holding a bow with nothing in the other upper hand shoots 50% faster, since one pair of arms draws while the other feeds arrows.',
      'Many Hands adds to it, up to 15% more. The character sheet and item comparison show shots per second when the bonus applies.',
    ],
  },
  {
    version: '0.85.0',
    date: '2026-12-13',
    notes: [
      'The Arcanist has four new skills. Wildfire: a monster that dies while burning bursts into flame, and the burst can set others off.',
      'Ice Lance is a spear of ice that passes through every enemy in its path and chills each one.',
      'Chain Lightning leaps from the enemy it strikes to others nearby, a little weaker with each leap.',
      'Static Pulse bursts out of you in a ring of lightning, hurting and stunning everything close.',
    ],
  },
  {
    version: '0.84.0',
    date: '2026-12-13',
    notes: [
      'The Reaver has four new skills. Cleave swings wide and strikes every enemy in an arc in front of you.',
      'Howl makes the enemies around you turn and run for a few seconds. Bosses, uniques and wardens stand their ground.',
      'Bloodlust: every kill restores some life, and a killing spree quickens your attacks.',
      'Blood Rage gives you more damage and life steal for a while, but you take more damage too.',
    ],
  },
  {
    version: '0.83.0',
    date: '2026-12-13',
    notes: [
      'Six more uniques have a power, each changing one class\'s skill: Ironwrath\'s Whirlwind drags nearby enemies toward you, Spark of the Old Mage makes Fire Bolt throw three bolts, Vael\'s Requiem adds two arrows to Multishot, Marrowcall raises two skeletons from one corpse and lets you command two more, Bellowsmaw makes Slag Burst keep half your Heat, and Firstclaw makes Congregation call two more workers.',
    ],
  },
  {
    version: '0.82.0',
    date: '2026-12-13',
    notes: [
      'Four uniques now have a power that changes how you fight, shown in the unique\'s colour on its tooltip. If you already own one, it has the power too.',
      'Cinderstep: your dodge roll leaves burning ground. Coldheart Loop: chilled enemies you kill burst into ice and hurt those around them. Knotted Vow: once a minute, a blow that would kill you leaves you at a quarter of your life. Graspfist: every third melee blow you land in a row is a critical strike.',
      'An item with a power is never shown as a plain upgrade, since it does more than its numbers. The Collection shows each unique\'s power too.',
    ],
  },
  {
    version: '0.81.0',
    date: '2026-12-13',
    notes: [
      'The monster that kills you is promoted: it gets a name, a new power and more life and damage, and announces that it has tasted blood. It waits in that area, marked in red on the map, until you come back.',
      'Killing your nemesis pays back the gold that death cost you, with a cry of Vengeance. Die to it again and it gains another power, up to four. Die to something else and the old one goes back to being an ordinary monster.',
      'Your nemesis keeps the wounds you gave it, so every attempt counts. Bosses and anything in a boss\'s hall never become one, and hardcore heroes don\'t come back to face theirs.',
      'Long messages across the screen now wrap on a phone instead of running off the edges.',
    ],
  },
  {
    version: '0.80.0',
    date: '2026-12-13',
    notes: [
      'Monsters now call out when they notice you, so you hear a pack before you see it in the dark. One of each pack calls, once; bosses still roar.',
      'Each kind of monster has its own voice. Imps chirp and squeal, beasts growl, the dead rattle and clatter, spirits moan and sigh, bats and kites screech, insects chitter and crunch, stone things rumble and crack, and people shout and cry out as they fall.',
    ],
  },
  {
    version: '0.79.0',
    date: '2026-12-13',
    notes: [
      'Sounds now come from where they happen. A blow struck to the left of your hero is heard from the left, and a fight far away is quieter. Off screen it is faint, not silent.',
      'Swings, hits, footsteps and deaths vary a little in pitch each time, so a big fight no longer sounds like one sound played over and over. Tunes such as level up, quest and rare drops are exactly as before.',
      'Your hero\'s own sounds stay in the middle at full volume.',
    ],
  },
  {
    version: '0.78.0',
    date: '2026-12-13',
    notes: [
      'Elite monsters can now roll four new modifiers, each of which asks you to fight differently. Warding: other monsters near it take 40% less damage while it lives, inside a faint ring; kill it first.',
      'Splitting: when it dies it bursts into two plain copies at a third of its life. They give no experience and drop nothing.',
      'Mana Burn: each of its hits that lands also burns away 12% of your maximum mana.',
      'Thorned: 15% of the melee damage you deal it comes back to you. Arrows and spells are safe.',
      'An elite has at most one of these four, so no single fight asks for two answers at once.',
    ],
  },
  {
    version: '0.77.0',
    date: '2026-12-13',
    notes: [
      'A new Collection page lists every unique and every set piece in the game. The ones any of your heroes have found show in colour with their name; the rest are dark shapes marked ???. Tap a found piece to see what it does.',
      'Open it from the title screen or from the stash. At the top it counts how many uniques and set pieces you have found out of all of them.',
      'The first time any hero picks up (or has identified) a unique or set piece you have never had, it says New for your collection. Your collection starts from what your heroes already carry, and it travels with an export.',
    ],
  },
  {
    version: '0.76.0',
    date: '2026-12-13',
    notes: [
      'The character sheet has a new Chronicle: time played, monsters slain (and how many were elites), deaths, gold gathered, your hardest hit, and every boss you have slain, how many times, and your best time against it.',
      'Boss times run from the moment you step into the hall until the boss falls, and are kept for each difficulty. A new best is announced as it happens.',
      'Heroes from before this version start their chronicle now, from nothing.',
    ],
  },
  {
    version: '0.75.0',
    date: '2026-12-13',
    notes: [
      'Every town now has a training dummy, a straw figure on a post north of the stash. Hit it with anything (attacks, skills, missiles, your servants or your hireling) and it shows the damage you do per second over the last five seconds, your biggest hit and your total.',
      'The dummy can\'t die and never fights back. It rocks on its post and sheds a little straw when struck, and gives no experience, gold or drops.',
      'Skills now work in town when you are standing within six paces of the dummy, so you can try out a new build without leaving town.',
    ],
  },
  {
    version: '0.74.0',
    date: '2026-12-13',
    notes: [
      'A boss\'s death is a moment now. The killing blow holds the action for an instant, then the world runs slowly while the boss falls. A ring of light sweeps out from the body and takes every monster still left in the hall with it (they give nothing), the braziers flare up, and the hoard appears as the ring fades. With Shake & flashes off, the boss falls at full speed.',
    ],
  },
  {
    version: '0.73.0',
    date: '2026-12-13',
    notes: [
      'Every melee blow you throw now leaves a bright arc sweeping across the front of your hero, at the distance the blow can reach. It is pale steel normally, and orange, blue, yellow-white or green when your weapon carries fire, cold, lightning or poison. Whirlwind, Leap Attack, Shockwave and Earthshaker keep their own effects.',
    ],
  },
  {
    version: '0.72.0',
    date: '2026-12-13',
    notes: [
      'The interface has sounds of its own now. Panels open and close with a soft page-turn. Putting on or taking off an item sounds like what it is made of: a metal clink for blades and heavy armour, a soft thump for leather and cloth, a woody knock for bows, staves and wands, and a small bright ting for rings and amulets. Spending a skill point plays a rising chime, and a stat point a short tick.',
    ],
  },
  {
    version: '0.71.0',
    date: '2026-12-13',
    notes: [
      'The death screen now lists the last five hits you took, newest first, with the killing blow on top and marked: who dealt each one, how much, and of what kind, such as "Gorefang the Cruel — 212 fire". An elite\'s modifiers are shown beside its name, and hits from no monster are named too: burning ground, a barrel blast, poison or frostbite.',
    ],
  },
  {
    version: '0.70.0',
    date: '2026-12-13',
    notes: [
      'The Game Menu has a volume slider under the Sound switch and another under the Music switch, so you can have quiet music under full sound, or the reverse. The change is heard while you drag, and it is remembered. Switching either off still silences it without losing where the slider was.',
    ],
  },
  {
    version: '0.69.0',
    date: '2026-12-13',
    notes: [
      'Arriving anywhere, by stairs, exit, waypoint or portal, now fades in from black over a moment instead of cutting straight to the new place. Your life and mana, the buttons and the area\'s name stay as they are, and you can move at once.',
    ],
  },
  {
    version: '0.68.0',
    date: '2026-12-12',
    notes: [
      'Your hero\'s footsteps can be heard now, in time with their legs. They crunch on snow, tap on stone, hiss softly on sand and glass, and pad on earth and grass, and they sit quietly under every other sound.',
    ],
  },
  {
    version: '0.67.0',
    date: '2026-12-12',
    notes: [
      'When you die, your hero now falls over and lands in a pool of blood, with a heavy hit, a shake of the screen and a death cry of their own in place of the monster death sound. The death screen comes up a moment later, once you have seen it happen.',
    ],
  },
  {
    version: '0.66.0',
    date: '2026-12-12',
    notes: [
      'When you die, the monsters that killed you lose interest a few seconds later and walk back to where they started, and heal once they are home. Walking back, you no longer find the whole pack waiting in a doorway for you, but you can\'t wear a pack down by dying over and over either. Bosses in their halls still keep their wounds.',
      'No monster starts close to where you come into a level or to its waypoint any more.',
    ],
  },
  {
    version: '0.65.0',
    date: '2026-12-12',
    notes: [
      'The world has small life in it now. Crows peck beside bones and graves in the Cinder Fields and the deserts and fly off as you come near, rats run across the floors of caves, chapels, catacombs and the cistern, fireflies drift through Gloomwood, and moths circle torches and fires. They are only scenery: you can\'t hit them and monsters ignore them. They follow the Weather effects setting.',
    ],
  },
  {
    version: '0.64.0',
    date: '2026-12-10',
    notes: [
      'The death screen now also names the monster behind fire or frost on the ground, a slam, a burst or a Bellwarden\'s ring, and says so when a barrel blast caught you. Before, those deaths named no one.',
    ],
  },
  {
    version: '0.63.0',
    date: '2026-12-10',
    notes: [
      'Archers and casters still step back when you close in, but more slowly, so a hero with a sword can catch them, even when chilled. Frostbitten Bowmen in the Drowned Mines and the Bellfounders\' Halls were the worst of it.',
    ],
  },
  {
    version: '0.62.0',
    date: '2026-12-10',
    notes: [
      'An item on the ground that would be better than what you have on shows a green arrow on its label, as it does in your backpack, so you can tell what is worth picking up.',
    ],
  },
  {
    version: '0.61.0',
    date: '2026-12-10',
    notes: [
      'Names and roles over townsfolk near the edge of a phone screen are nudged in instead of being cut off.',
    ],
  },
  {
    version: '0.60.0',
    date: '2026-12-10',
    notes: [
      'The death screen says what killed you, like "Slain by an Imp Hexer" or "Frozen to death", and exactly how much gold you lose, instead of "some of your gold".',
    ],
  },
  {
    version: '0.59.0',
    date: '2026-12-10',
    notes: [
      'On a phone held sideways, the backpack in a shop has bigger squares, easier to tap.',
    ],
  },
  {
    version: '0.58.0',
    date: '2026-12-10',
    notes: [
      'Fixed the "If you equip it" comparison: since 0.51, lines for stats that would go up shrank to nothing and piled on top of each other. They read as a tidy list again.',
    ],
  },
  {
    version: '0.57.0',
    date: '2026-12-10',
    notes: [
      'Gambling is cheaper: a Mystery Ring at level 30 costs about 13,000 gold instead of 20,000.',
      'A gamble now comes up rare or better about one time in three, and a unique one time in thirty. Gambled uniques lean toward things your class can use, as drops do.',
      'Shop prices are written with thousands separators, like your gold.',
    ],
  },
  {
    version: '0.56.0',
    date: '2026-12-10',
    notes: [
      'Big monsters draw back before they strike: a brute or a colossus gives you a moment to step out of reach, and the largest bosses take over half a second to bring a blow down. Small things like imps strike as fast as before.',
    ],
  },
  {
    version: '0.55.0',
    date: '2026-12-10',
    notes: [
      'New players see ground labels only on magic items and better, so the junk does not bury the good drops. Press Z, or change Item labels in the menu, to see every item again.',
      'Town Portal scrolls are now labelled whatever the label level, like potions.',
    ],
  },
  {
    version: '0.54.0',
    date: '2026-12-10',
    notes: [
      'Gold on the ground is picked up when you walk within a stride of it, so you no longer have to step right onto each pile.',
    ],
  },
  {
    version: '0.53.0',
    date: '2026-12-10',
    notes: [
      'The exit that leads toward your current objective has its name in gold, and a gold ring marks it on the minimap once you have found it.',
      'The full map (Tab or M) names every exit you have found.',
    ],
  },
  {
    version: '0.52.0',
    date: '2026-12-10',
    notes: [
      'Fewer drops are plain white items: about half now, down from nearly two in three. More of what falls is magic, and a few more are rare.',
    ],
  },
  {
    version: '0.51.0',
    date: '2026-12-10',
    notes: [
      'Items in your backpack, your stash and the shops show a small green arrow when wearing them would be a plain upgrade: everything they change gets better. Trades, like more damage for less life, are left for you to judge.',
    ],
  },
  {
    version: '0.50.0',
    date: '2026-12-10',
    notes: [
      'Unique items are now orange: their names, labels, light beams and backpack tiles. They no longer look like rare items (yellow) or gold.',
    ],
  },
  {
    version: '0.49.0',
    date: '2026-12-10',
    notes: [
      'On a phone held sideways, the inventory puts your equipment and backpack side by side, so the cells are about a third bigger and easier to tap.',
    ],
  },
  {
    version: '0.48.0',
    date: '2026-12-10',
    notes: [
      'How to Play is split into short sections, starting with your own class. Notes for other classes are gone.',
      'Its controls table shows only touch controls on a phone and only mouse and keys on a computer.',
    ],
  },
  {
    version: '0.47.0',
    date: '2026-12-10',
    notes: [
      'The first step into the cold in Act 3 stops for a moment while Wren tells you how the ember works: what burns it down, what feeds it, and what happens when it goes out.',
      'A message warns you when the ember burns low, before it goes out.',
      'How to Play explains the ember.',
      'In the cold the quest objective no longer sits on top of the ember meter.',
    ],
  },
  {
    version: '0.46.0',
    date: '2026-12-10',
    notes: [
      'Slaying Vhorza in the Hellforge on Normal now earns a respec, so a first build can be mended without finishing the whole difficulty.',
      'The respec line in the Character and Skills panels says where the next one comes from.',
    ],
  },
  {
    version: '0.45.0',
    date: '2026-12-10',
    notes: [
      'The Game Menu has a new Message Log: the last forty messages, newest first, so a quest update, a shrine\'s blessing or a full-pack warning that scrolled by mid-fight can still be read.',
      'Gold messages, such as quests finished, levels gained and points to spend, now stay on screen twice as long.',
      'Big announcements across the middle of the screen now wait their turn instead of wiping each other out, so a killing spree no longer hides the name of a purged area. A boss\'s name still comes up the moment its fight begins.',
    ],
  },
  {
    version: '0.44.0',
    date: '2026-12-10',
    notes: [
      'At the healer and the smith, a new button under your pack sells every plain item in it at once, and says how many and for how much before you press it.',
      'It only sells plain white and grey gear. Magic and better items, anything you have worked at the forge and anything with a gem in it always stay in your pack.',
    ],
  },
  {
    version: '0.43.0',
    date: '2026-12-10',
    notes: [
      'Every hero now regains a little mana every second on top of the usual share of their maximum. A new hero with a small pool can use their skills again within a few seconds instead of waiting half a minute, and leans far less on mana potions.',
    ],
  },
  {
    version: '0.42.0',
    date: '2026-12-10',
    notes: [
      'Unique items now favour your class: your own class\'s weapons and armour turn up most, then weapons you can wield, and other classes\' gear much less often.',
      'Magic (blue) items drop ready to use, with their properties showing. Only rare, set and unique items still need the sage.',
      'Gear from monsters now keeps pace with you: an area you have outgrown drops items made at most four levels below yours, up to six above the area itself, so the loot you find in Act 3 is worth comparing against the smith\'s.',
    ],
  },
  {
    version: '0.41.0',
    date: '2026-12-10',
    notes: [
      'Every melee blow that lands now bites with a tiny pause, so an ordinary swing feels as solid as a critical hit. Crits and crushing blows still pause longest.',
      'The pause never stacks into a stutter when you hit fast or hit many at once, and the Shake & flashes switch in the menu turns it off.',
    ],
  },
  {
    version: '0.40.0',
    date: '2026-12-10',
    notes: [
      'Iron Skin now also cuts the physical damage the Reaver takes, by 6% at its first rank, growing to about a third.',
      'Frost Shell now takes part of every blow out of the Arcanist\'s mana instead of their life, from 13% at its first rank to nearly half, for as long as there is mana to spend.',
      'The Arcanist is sturdier, with more life to start and more from every level and point of Vitality. Fire Bolt, Ice Bolt and Fireball hit harder at every rank.',
      'War Cry\'s damage grows much faster with its rank, Whirlwind hits harder at every rank (+76% at rank 1, +380% at rank 20), and each Charged Bolt does about half again as much.',
    ],
  },
  {
    version: '0.39.0',
    date: '2026-12-10',
    notes: [
      'A Fire Enchanted monster no longer explodes the instant it dies. A red ring marks the blast, and it goes off a moment later, so a quick step gets you clear.',
      'Rime-Thralls and Glass Scarabs crack inside a ring of frost before their shards fly, giving you a moment to get out of the way.',
      'Cold hits now chill you for as long as the hit was hard. A splinter of ice slows you for under half a second, a heavy blow for the full second and a half. Melee heroes in Act 3 spend much less of the fight slowed.',
    ],
  },
  {
    version: '0.38.0',
    date: '2026-12-10',
    notes: [
      'A new line under the area name always tells you what to do next: which boss to hunt and where, when to go back to the sage, and when to take the caravan on to the next act.',
      'It follows the quest you are furthest along, so a cave you left half-purged does not hold you back once you have moved on.',
      'A brand new hero now hears how things stand at Emberwatch Camp before taking a first step.',
    ],
  },
  {
    version: '0.37.0',
    date: '2026-12-10',
    notes: [
      'Townsfolk now say what they do under their names: who heals, who trades gear, who gives quests and identifies items, who gambles, who hires out companions and who drives the caravan.',
      'When you have finished a quest, a gold ! hangs over the sage until you go and collect your reward, and the sage shows as a bigger gold dot on the map.',
      'Killing a quest boss now tells you to return to the sage in town, and names them.',
      'The level-up message now says you have 5 stat points and a skill point to spend, and which buttons to press.',
    ],
  },
  {
    version: '0.36.0',
    date: '2026-12-03',
    notes: [
      'Three new shrines can turn up in the wilds. A white Clarity Shrine makes your skills cost no mana for 40 seconds.',
      'A turquoise Gem Shrine bursts into three gems on the spot, finer the deeper into the world you are.',
      'A lilac Echo Shrine makes every attack skill and spell you use go off a second time a moment later, at the same target, for free and at half the damage, for 30 seconds. It does not copy dodges, potions, town portals, plain attacks, buffs, summons, curses or heals.',
      'Clarity and Echo show their time left beside your other shrine blessings, and ring your hero while they last.',
    ],
  },
  {
    version: '0.35.0',
    date: '2026-12-03',
    notes: [
      'Every boss hall now has its own floor, so you can tell whose room it is from the door. The Drowned Bishop and Warden Krell keep cracked flagstones and a faded red carpet from the door to the middle. Vhorza\'s hall and the forges of the Ember Road have glowing cracks running out from a scorched ring. Skarn and Old Corvin have sand drifted into the corners and a dry channel across the floor. The Frostwright has frost creeping in from the walls and a frozen pool in the middle. Vizier Ohm-Tet\'s tomb is hung with old webs and egg sacs.',
      'The painting is only on the floor. Nothing on it gets in your way or hurts you, and it costs nothing extra to draw on a phone.',
      'Underforge floors built of rooms paint their wardens\' halls the same way, to match the kind of floor they are.',
    ],
  },
  {
    version: '0.34.0',
    date: '2026-12-03',
    notes: [
      'On phones that can vibrate, the game now buzzes in your hand: a short tap when a blow takes a big bite of your life, a double pulse as your life drops below a quarter, a thump when a boss\'s great attack lands on you, and a long rumble when a boss dies.',
      'Levelling up, a unique or set item dropping, and pressing the Dodge button each have a buzz of their own, so you can feel them with the sound off.',
      'A flurry of hits never becomes a buzz storm: only one buzz starts at a time.',
      'The Game Menu has a Vibration switch, on to begin with. It only appears on phones that can vibrate (iPhones cannot).',
    ],
  },
  {
    version: '0.33.0',
    date: '2026-12-03',
    notes: [
      'Walking through a boss\'s veil changes the music: a faster, darker theme with a low drone and the drums driving, played at full force for as long as the boss bar shows.',
      'When the boss falls, a short rising call sounds, and the area\'s own music comes back.',
      'Dying in a hall or leaving it mid-fight brings the area\'s music back too; the Music switch still silences all of it.',
    ],
  },
  {
    version: '0.32.2',
    date: '2026-12-03',
    notes: [
      'A monster that lands exactly where you stand now steps out of you. Before, a Bone Archer there could never hit you, and a Hunter\'s arrows flew straight past it.',
      'Two monsters that appear on the same spot now spread apart instead of staying merged into one figure.',
    ],
  },
  {
    version: '0.32.1',
    date: '2026-12-03',
    notes: [
      'A hero or monster caught against a wall no longer freezes where it stands. Whatever leaves a body overlapping a wall, such as a knockback, a blink, a leap or a summon, it now steps clear on its next move, onto the near side of the wall and never through it. A hall\'s veil counts as a wall for this.',
      'The largest monsters, such as the Glutton in the Hollow Cave, could stand frozen where they first appeared, or later stand astride a pillar where you could not hit them. They now walk and fight like the rest, and keep clear of pillars.',
    ],
  },
  {
    version: '0.32.0',
    date: '2026-12-03',
    notes: [
      'Fall in a boss\'s hall and the death screen now has a Return to the hall button. One press wakes you at the hall\'s door with full life, so there is no long walk back.',
      'The usual price of dying still applies: you lose the same gold (and experience on higher difficulties) as respawning in town.',
      'Hardcore deaths, and deaths anywhere else, show the death screen as before.',
    ],
  },
  {
    version: '0.31.0',
    date: '2026-12-03',
    notes: [
      'Sort now packs the biggest things into the top left first, so the free space in your pack or stash ends up in one block.',
      'Sorted items sit with their own kind: weapons, then armour, jewellery, gems and everything else, with the best of each first.',
      'Sort is on the pack, the stash and the shared stash, and is easier to tap on a phone.',
      'If a full pack can\'t be laid out more tidily, Sort leaves it exactly as it was.',
    ],
  },
  {
    version: '0.30.0',
    date: '2026-12-03',
    notes: [
      'The Item labels setting in the menu now has four levels: All, Magic and better, Rare and better, and Off. Gold, potions, gems, and set and unique items always get a label unless labels are off.',
      'Press Z to step through the levels while you play. A short message says which one you are on.',
      'Items without a label are still on the ground and drawn as before. Tap or click the item itself to pick it up.',
      'If you had turned labels off, they stay off.',
    ],
  },
  {
    version: '0.29.0',
    date: '2026-12-03',
    notes: [
      'Bosses now wait in great eight-sided halls. Each hall has one door, a glowing mark on its floor, four pillars to fight around and four braziers. The Drowned Bishop, Warden Krell, Vhorza, Skarn, Vizier Ohm-Tet, Old Corvin, the Frostwright, the Echo and the Unlit each have one, and so do the wardens and bosses of Underforge floors that are built of rooms.',
      'A veil of light seals the door, and the boss\'s name hangs over it. Nothing inside can be woken or hurt from outside. Walk into the veil and you are carried through with your servants, and the fight begins.',
      'Every boss is named across the screen as its fight starts. While you fight, its life is shown on a wide bar at the top of the screen, with a notch at each point where the boss changes.',
      'If you die or leave, the hall resets. The boss goes back to its mark and keeps its wounds, and whatever it called up is gone. When you wake in town a portal back to the hall\'s door is waiting, and it costs no scroll.',
      'Killing the boss breaks the veil for good and leaves its hoard, a gilded chest. Open it for heaps of gold, the drops of a unique monster, and one item that is always rare or better and made for your class.',
      'Gorvath and Karrik, who fight in the open, get the name and the life bar too and leave hoards of their own. The Brass Wyrm gets the life bar.',
      'Levels with a hall are a little larger to make room for it, and you now come in at the room furthest from the boss.',
    ],
  },
  {
    version: '0.28.1',
    date: '2026-11-27',
    notes: [
      'The Hunter is now drawn as a man, with short dark hair and a beard, on the campfire screen, in the hero list and in the game.',
      'The Hunter hits harder and lasts longer, so the class keeps pace with the others. Multishot does more damage with every arrow at every rank. Critical Eye gives a higher chance of double damage. The Hunter starts with a little more life and gains more from each level and each point of Vitality.',
    ],
  },
  {
    version: '0.28.0',
    date: '2026-11-27',
    notes: [
      'The Huntress is now the Hunter, with a new skill tree in three branches: Archery, Arcane and Venom. Frost Arrow, Exploding Arrow, Storm Arrow and Evade are gone. A Huntress you already have becomes a Hunter, and every skill point you spent is given back for you to place again. Items that gave "+ to Huntress Skills" now give "+ to Hunter Skills".',
      'Archery keeps Power Shot, Multishot, Strafe and Critical Eye, and adds Quarry. Quarry marks the strongest champion, unique or boss near you with a red ring. You hit it harder, and your attacks go for it first.',
      'Arcane arrows glow violet and get through part of a monster\'s resistances. Phase Step lets you evade some blows, and your dodge roll goes further and leaves a burst behind. Drawn Shot fires a great piercing arrow every few seconds on its own. Arcane Ruin is a beam that cuts through every enemy in a line.',
      'Venom: Toxin Coating puts poison on every arrow, and your poison builds up with each hit. Venom Cloud leaves a cloud that poisons a whole pack. Corrode makes poisoned enemies take more damage from you. Blight Bloom passes the poison in a dying enemy on to the ones around it.',
      'In the cold of Act 3, arcane skills keep your ember alight the way fire skills do.',
      'The Grim Hunter\'s Quiver now raises Venom skills by 3 when the full set is worn.',
    ],
  },
  {
    version: '0.27.0',
    date: '2026-11-27',
    notes: [
      'Better gear for Nightmare and Hell. Every weapon and piece of armor now comes in two finer tiers. Emberforged versions have twice the damage or defense and start dropping in Nightmare. Hellforged versions have three times and drop late in Nightmare and all through Hell. Both need more strength and a higher level, and glow in their tier\'s colour in your bags.',
      'Items found in Nightmare and Hell can roll stronger magic properties than anything in Normal, like up to 230% enhanced damage, 45% to a resistance, or +2 to your class skills.',
      'Twenty-six new uniques: an Emberforged and a Hellforged weapon for every class, and one of each tier for body armor, helms, shields, gloves, boots and belts. In Hell the humblest early uniques stop dropping.',
      'Reforge at the forge: once you have reached Nightmare and your forge mastery is Master, you can rebuild an item on its Emberforged base, and at Grandmaster, once you have reached Hell, on its Hellforged one. A unique or set item grows with it. Its strength, life and other plain amounts double, then triple, and its enhanced damage and defense go up. Resistances, speeds and skill bonuses stay the same. Magic and rare items keep their properties as they are. It costs a lot of gold, Cinders and Essence of every element.',
      'Shops sell Emberforged gear in Nightmare and Hellforged gear in Hell.',
      'The Normal campaign drops the same things as before. Deep floors of the Underforge and gambling at a high level can turn up Emberforged gear.',
    ],
  },
  {
    version: '0.26.3',
    date: '2026-11-25',
    notes: [
      'The game runs much faster on phones, even standing in town. The ground used to be drawn tile by tile, several hundred tiles every frame, and on some phones that alone held the game to around ten frames a second. It is now drawn once and moved as you walk, with new ground added as you explore. It looks the same as before.',
    ],
  },
  {
    version: '0.26.2',
    date: '2026-11-21',
    notes: [
      'Fights on phones run smoother. Monsters that flash when hit, or glow blue with cold or green with poison, used to cost the phone several times as much to draw as the rest of the monster, so a few of them at once made the game stutter. They now cost about the same as any other monster and look the same as before. Your hero flashing when hurt and a Forgewright glowing with Heat are cheaper in the same way.',
      'When a phone does fall behind, the game now notices and draws the world at a lower resolution until it catches up. Before, it often missed the slowdown and stayed at full sharpness.',
    ],
  },
  {
    version: '0.26.1',
    date: '2026-11-19',
    notes: [
      'Big crowds of monsters stutter less on phones. When the game starts to fall behind, it draws the world at a slightly lower resolution until things calm down, then goes back to full sharpness. The buttons, orbs and text stay sharp throughout.',
    ],
  },
  {
    version: '0.26.0',
    date: '2026-11-18',
    notes: [
      'The Daily Descent: once the Underforge is open, every waypoint offers a run through today\'s floors. Everyone playing on the same day gets the same floors, monsters, afflictions and bosses, and it always starts at the first floor.',
      'Play it with your own hero. It does not change where your own Underforge descents can start from.',
      'The run keeps the deepest floor you reach, the time since it began and how many times you died. The clock keeps running in town.',
      'Coming up to town through a portal or the stairs asks whether to end the run or keep going. You can also end it from the waypoint or the game menu. On Hardcore, dying ends it. On softcore, dying counts as a death and you can carry on from the waypoint at the deepest floor you reached.',
      'Only your first run each day counts. You can play it again, but later runs are marked unofficial.',
      'When a run ends you get a result card to copy and share, like "Hellforge Daily · Nov 18 · Huntress lvl 52 · Hell · Floor 14 · 22:41 · 3 deaths". Your best result is shown at the waypoint.',
    ],
  },
  {
    version: '0.25.2',
    date: '2026-11-17',
    notes: [
      'Casting Town Portal no longer pulls you through at once. The portal opens beside you and stays open; walk into it when you are ready to go to town.',
      'You can now open a portal before a hard fight, so you have a way out close by if things go badly.',
    ],
  },
  {
    version: '0.25.1',
    date: '2026-11-17',
    notes: [
      'Bows in the inventory now stand upright and fit inside their slot. Bigger bows like the Long Bow used to lean over and get cut off at the edge.',
      'Forgewright, playing with a mouse: the button to talk to someone or pick something up no longer covers the Heat gauge. It now sits just above it.',
    ],
  },
  {
    version: '0.25.0',
    date: '2026-11-16',
    notes: [
      'A second set for every class. Each class\'s first set raises all of its skills; the new ones each lean into one branch of the skill tree, so there is now a choice to make.',
      'Worn in full, a new set adds +3 to every skill you have learned in its branch. Items can now say "+3 to Faith Skills" or "+3 to Cold Skills", and the Skills panel shows the bonus on those skills only.',
      'Reaver: Howl of the Red Teeth (Warcries). Arcanist: Winterwalker\'s Regalia (Cold). Huntress: The Grim Hunter\'s Quiver (Arrowcraft).',
      'Necromancer: The Expelled Scholar\'s Effects (Summoning). Forgewright: The Truestone Foundry (Constructs). Hiveborn: Vestments of the Painted Faithful (Faith).',
      'All six are four pieces on light gear you can wear early, and like the first sets their pieces drop more often for the class they were made for.',
      'A bonus to another class\'s branch is marked "(no effect)" on the item.',
    ],
  },
  {
    version: '0.24.0',
    date: '2026-11-16',
    notes: [
      'Five new uniques for the Hiveborn, which until now had nothing unique to wear but weapons.',
      'The Splattered Carapace is body armour with a Soldier\'s paint on it: +35% claw damage. The Checkered Sash is a belt that sharpens the claws by another 25%.',
      'Twin Grips of the Slayer are gloves for a weapon in each hand: an off-hand weapon adds 30% more of its damage to every blow.',
      'Censer-Bearer\'s Cowl is a helm for the faithful, and A Very Fine Feather is an amulet for anyone who likes to shoot at things with wings. Both add to Hiveborn skills.',
      'Claw and off-hand bonuses do nothing for heroes with only two arms, and the item says so.',
    ],
  },
  {
    version: '0.23.2',
    date: '2026-11-15',
    notes: [
      'Shieldbearers and Bowmen look like themselves again. Since the Brass Wyrm arrived in 0.22.0 they had been drawn as small dragons; they always fought as the hirelings they are.',
    ],
  },
  {
    version: '0.23.1',
    date: '2026-11-15',
    notes: [
      'The Skills panel has one Hotbar row instead of two rows of slot buttons. It shows all four slots and what is in each. Choose the selected skill or Basic Attack, then tap a slot to put it there.',
      'Putting a skill in a slot when it is already in another one swaps the two, so the same skill is never on the bar twice.',
    ],
  },
  {
    version: '0.23.0',
    date: '2026-11-14',
    notes: [
      'The Brass Wyrm has another shape. Speak to him and the dragon is gone: a tall man in red and gold is standing on the hoard instead, because he finds it more convenient for talking. Challenge him or rob him and you get the dragon back.',
      'A well-dressed stranger now stands in Emberwatch Camp and in Tel Maresh, looking the place over. He has something to say about a cave above Gloomwood, and rather more to say once you have been up there.',
      'The dragon has been redrawn: a scaled hide with a pale plated underside, a neck and tail that taper, a horned and frilled head with a proper jaw and teeth, wings of membrane stretched over long fingers, and smoke from his nostrils. Fire shows in his throat before he breathes it.',
      'In the air he now casts a dragon-shaped shadow, wings beating, that grows as he comes down.',
    ],
  },
  {
    version: '0.22.0',
    date: '2026-11-14',
    notes: [
      'Something is asleep above Gloomwood. There is a cave high on the ridge that no quest sends you to, and in it Tyriach, the Brass Wyrm, on a hoard. He is far stronger than anything else in the wood: if you find him early, come back later.',
      'He would rather talk than fight. Walk up and speak to him and he will, at length. He has a letter that needs carrying to the captain in Tel Maresh, and he pays for errands from the hoard.',
      'Or challenge him. He breathes a fan of fire that is marked on the ground before it lands, beats his wings to throw you across the cave, splits into copies that cast no shadow, and takes to the air where you cannot reach him while fire comes down. Watch his shadow: that is where he lands.',
      'He does not die. Wear him down far enough and he yields, and you choose one of three things from the hoard: a unique, a set piece or a rare.',
      'Or rob him while he sleeps. All three chests of the hoard pay out at once, and he wakes up. He hits harder, takes longer to give up, and pays nothing more when he does.',
      'He is there again on Nightmare and on Hell. A Hiveborn with Sky Hunter will find that he counts as a bird. He does not agree.',
    ],
  },
  {
    version: '0.21.0',
    date: '2026-11-14',
    notes: [
      'A new New Hero screen. The six classes stand round a campfire, drawn large and sharp, each wearing gear that says who they are. They breathe and shift in the firelight while you choose.',
      'Tap a hero, or their name underneath, to pick them. The one you pick steps into the light and shows off: a swing, a drawn bow or a spell. Below, you see what the class is and its three skill branches.',
      'Your saved heroes now have portraits on the title screen, wearing what they are wearing.',
    ],
  },
  {
    version: '0.20.0',
    date: '2026-11-14',
    notes: [
      'A sixth class: the Hiveborn, a four-armed insect from a hive buried under the Glass Sea, and the first hero who is not human. Pick one on the New Hero screen.',
      'Four arms. A one-handed weapon can go in either upper hand: pick Equip Main Hand or Equip Off Hand. An off-hand weapon adds half its damage to every blow. A two-handed weapon or a bow can be held with a shield or a second weapon beside it, which nobody else can do.',
      'Claws. The lower arms are claws, and their damage is added to every blow you strike up close. They grow with your level and Strength. With a bow in hand, a plain attack shoots at range and claws anything within reach.',
      'Soldier skills: Rend strikes with every arm (and works with a bow in hand, using the claws), Carapace thickens your plates and sharpens your claws, Many Hands gets more out of an off-hand weapon, Hold the Line plants your feet, and Fourfold Strike hits everything in front of you.',
      'Archer skills: Loose, Volley and Skyfall, and Sky Hunter, which makes you deadlier with a bow and deadlier still to bats, kites and anything else that flies.',
      'Faith skills: Prayer of Mending heals you and everyone at your side, hirelings included. Ward of Faith takes blows for you. Congregation calls Workers up out of the ground to fight for a while, with no corpses needed. Hymn of the Hive makes all your allies hit harder. Sky Above strikes and stuns everything near you.',
      'New gear: "Hive\'s" items that add to Hiveborn skills, three uniques (Firstclaw, Skywatcher and The Free Queen\'s Fang) and a set, the Shell of the Glass Hive.',
      'A couple of the sages have something to say about a Hiveborn walking in.',
    ],
  },
  {
    version: '0.19.0',
    date: '2026-11-14',
    notes: [
      'The Skills panel is now a skill tree. Each class\'s skills are laid out in three branches, with a row for each level they open at and a line from every skill to the ones it requires.',
      'You can see where a skill stands at a glance: learned skills show their rank, skills you can put a point in glow, and locked ones say what they are waiting for, a level or another skill.',
      'Tap a skill to see it in full beside the tree: what it does now and at the next rank, what it requires, what it leads to, and which skills it grows with. Its lines and neighbours light up in the tree, and tapping a skill\'s name in the details jumps to it.',
      'Nothing about the skills themselves has changed: the same skills, requirements, synergies and numbers as before.',
    ],
  },
  {
    version: '0.18.0',
    date: '2026-11-14',
    notes: [
      'A shared stash. The stash in town now has two tabs: your hero\'s own, and one that every hero on this device can reach. Leave a bow for your Huntress with your Reaver and she will find it there.',
      'The shared stash holds gold as well as items, and is as big as a hero\'s own. Hardcore heroes share one of their own, apart from everyone else\'s.',
      'It travels with Export / Import. If the device you import onto already has things in its shared stash, you are asked before they are replaced.',
      'The sage identifies what is in the shared stash along with everything else.',
    ],
  },
  {
    version: '0.17.0',
    date: '2026-11-14',
    notes: [
      'Hirelings. A captain now stands in every town and will hire out one companion to walk with you.',
      'Three to choose from. The Shieldbearer is tough and fights up close. The Bowman shoots from behind you. The Ember-Keeper throws fire, sets monsters alight, and is a little warm to stand beside on the Ember Road.',
      'A companion fights at your level and grows as you do, follows you between areas and through portals, and mends between fights and in town. Monsters will turn on them as they do on any servant.',
      'If they fall, any captain will bring them back for a fee, a good deal less than hiring anew. Your own death does not cost you your companion.',
      'Their name and how hurt they are show above your life orb. Hiring another kind replaces the one you have.',
    ],
  },
  {
    version: '0.16.0',
    date: '2026-11-14',
    notes: [
      'Respec. Each difficulty you finish earns one respec: Normal, Nightmare and Hell, three in all. Heroes who have already finished a difficulty have theirs waiting.',
      'Spend it from the Character or Skills panel. Every skill point and attribute point comes back to be placed again; your gear, level and quests are untouched. It asks twice first.',
      'Skeletons, golems, turrets and standing spells made with your old skills are dismissed when you respec. Shrine blessings stay.',
    ],
  },
  {
    version: '0.15.0',
    date: '2026-11-14',
    notes: [
      'The Underforge: an endless dungeon under the Hellforge\'s Heart. Finish the Ember Road and it opens at every waypoint, on each difficulty in turn.',
      'Every floor is rolled fresh: a crypt, a cistern, a frozen mine or a storm of glass, with monsters from all three acts. Each floor is one level harder than the last, and elite packs grow thicker the deeper you go.',
      'A warden holds the stairs. Kill it and the way down opens; it shows on the automap once you are close. Every fifth floor belongs to a boss you have met before, risen again.',
      'Afflictions. From the third floor down, everything on a floor shares a modifier (Extra Fast, Extra Strong, Stone Skin and others), then two, then three.',
      'The deeper the floor, the better the dead pay: magic find and gold find rise with depth, every warden drops like an elite, and each one leaves Cinders for the Forge.',
      'Clear a boss floor and your next descent can start from the floor below it. Your deepest floor is kept on the character sheet.',
      'Cold floors bring the ember and braziers with them, and glass floors their sandstorms. A town portal still takes you home and back, and climbing out leads to Emberwatch Ruins.',
    ],
  },
  {
    version: '0.14.0',
    date: '2026-11-12',
    notes: [
      'The Forge. A forge now stands beside the blacksmith in every town. Walk up to it (or ask the smith) to improve the gear you want to keep with the loot you do not.',
      'Salvage breaks an item into Cinders. Magic and better items also give Essences of Fire, Cold, Lightning or Poison, matching the element they carried. One button salvages every plain item in your backpack.',
      'Heat spends Cinders to add a forge level, up to +10. Each level adds 4% to a weapon\'s base damage or an armor\'s defense, and the item is shown as "+7 War Axe"; from +7 it throws sparks. Heating cannot fail up to +5. From +6 it can, and a failure cracks the item back one level. For Hardcore heroes a failed heat to +8 or beyond can shatter the item for good, and the forge asks twice first.',
      'Strike by hand, if you like: a hammer-timing game that adds up to 10% to the chance when you strike while the metal glows white. It never costs anything to miss or skip, it waits as long as you need, and it works by tap, click or the Space bar.',
      'Temper re-rolls one affix of your choice for gold and Cinders. Quench spends an Essence to add elemental damage to a weapon or a resistance to armor and jewelry, or to convert the one already there. Ember-Seal locks one affix so tempering cannot touch it; it is expensive.',
      'Smelt three items of the same type and rarity into one of the next rarity: plain to magic, magic to rare, and, for a master, rare to a unique or set piece.',
      'Forge mastery grows with every job. Each rank makes work a little cheaper and heats a little likelier, and ranks teach socket punching, Ember-Seal and smelting legends. Forgewrights pay less and fail less at the forge.',
      'Once you carry Vhorza\'s ember, the forge burns white, heats succeed more often, sealing costs half, and she has a few words for your best work.',
      'With a mouse, hover an item at the forge and press H heat, J strike by hand, T temper, Q quench, L ember-seal, P punch socket, M crucible or S salvage.',
    ],
  },
  {
    version: '0.13.0',
    date: '2026-11-12',
    notes: [
      'A fifth class: the Forgewright, a smith-warden who fights with a great two-handed hammer and builds things mid-fight. Pick one on the New Hero screen.',
      'Hammer skills. Sunder cracks armor so the target takes more physical damage, Anvil Drop brings an anvil down out of the smoke to crush and stun, Shockwave throws back everything in front of you, and Earthshaker sends out three widening tremors.',
      'Constructs. A Ballista Turret shoots whatever comes in range (up to three at once), a Bellows Turret roasts what stands in front of it, and a Furnace mends you and everything on your side that stands near it. Turrets and furnaces stay where you build them and wind down after a while. The Brass Sentinel is a wind-up golem that walks with you, follows you between areas and draws enemies to itself. Monsters attack all of them, and Gearwork makes them tougher.',
      'Heat. Every hammer blow that lands builds Heat, shown on a gauge above the experience bar. With Temper, the hotter you are the more fire your blows carry. Slag Burst spends all of it in one blast, bigger the more you had, and above 75 it leaves the ground burning. Reach 100 and you overheat: you burn until you cool below 60 or vent. White Heat holds you at full Heat without burning for a few seconds, then leaves you there.',
      'On the Ember Road, a Furnace warms the ember like a brazier, and a smith running at 75 Heat or more keeps a little of the cold off.',
      'New gear: two-handed hammers (Sledge, War Hammer, Great Maul, Obsidian Maul), which any melee class can swing; four Forgewright uniques; the Emberwright\'s Harness set; and "Smith\'s" items that add to Forgewright skills.',
      'Skill buttons for constructs show how many are standing against the limit, and Slag Burst greys out until there is enough Heat to vent.',
    ],
  },
  {
    version: '0.12.0',
    date: '2026-11-12',
    notes: [
      'Act 3: The Ember Road. The ember Vhorza left you is dying, and the cold she held back for four hundred years is loose. Finish Act 2 and the caravan will take you north, to what is left of Emberwatch under the snow.',
      'Five new areas with their own art, music and weather: Rimefall Pass, the frozen Drowned Mines, the Bellfounders\' Halls, the Cold Furnace and the Hellforge\'s Heart. Four new quests, and an ending.',
      'Warmth. In the cold your ember burns down, and its light shrinks with it. Once it is out, frostbite builds: first it slows you, then it wounds. Walk up to a brazier to light it and stand in its glow to refill the ember. Fire skills, burning blades and burning monsters keep you warm too. A meter under the area name shows how much heat you have left.',
      'Whiteouts roll down Rimefall Pass and burn the ember down faster. Light every beacon on the pass for Wren and she will teach you something.',
      'Rime-Thralls burst into shards of ice that sap your ember, unless you burn them. Bellwardens raise a bell and ring a shockwave that you have to dodge-roll through. Slag Golems turn molten in fire and firelight (stronger, faster) and brittle when chilled. Hearth-Eaters drink your ember from a distance, but cannot while you stand by a fire.',
      'Three new bosses. The Frostwright\'s cold snap spares only those sheltering at a lit brazier. Corvane\'s Echo cannot be hurt until you break his phylactery. And the Unlit, in the heart of the forge, snuffs out fires and feeds whenever your ember is dark.',
      'New gear for Act 3: fourteen new weapons and armours, ten uniques and a five-piece set, the Vigil of the Ember Road.',
      'Nightmare and Hell now unlock at the end of Act 3, and both are harder. Heroes who already unlocked them keep them.',
    ],
  },
  {
    version: '0.11.2',
    date: '2026-11-12',
    notes: ['Holding a skill button on a phone no longer pops up the skills panel in the middle of a fight. Skills are assigned from the Skills panel.'],
  },
  {
    version: '0.11.1',
    date: '2026-11-12',
    notes: [
      'Smoother on phones, most of all in long fights and on 120 Hz screens. Corpses no longer cost anything to keep on screen, the automap only redraws when you explore, and fast displays no longer draw every moment twice.',
    ],
  },
  {
    version: '0.11.0',
    date: '2026-11-11',
    notes: [
      'Dodge roll. Press Space (or the new ➠ button) to roll out of danger. Nothing can hit you mid-roll, and it cuts short a swing or a cast.',
      'Killing sprees. Kill quickly and a counter starts to climb: Killing Spree, Rampage, Massacre and beyond. Each rank makes you run faster, makes kills worth more experience, and gives you back some life and mana.',
      'Soul orbs. The dead sometimes leave a red or blue orb behind. Walk over it to restore life or mana (and mend your servants). Elites and bosses always drop them.',
      'The Tithe Imp. A golden imp with a sack of loot may be hiding in any area. It never fights. It runs, shedding gold with every blow, and opens a portal after fifteen seconds. Kill it first for the jackpot.',
      'Four new shrines. Storm strikes nearby monsters with lightning, Fortune makes the dead give up more gold and better items, Fleet speeds you up, and the purple Cursed Shrine calls three waves of ambushers and pays out a hoard if you survive.',
      'Three new elite modifiers. Lightning Enchanted monsters throw sparks when struck, Teleporters blink to your side, and Bombardiers mark the ground before fire rains on it.',
      'Purge an area. Kill everything in an area for bonus experience and a pile of loot. The last five monsters show on the automap so you can find them.',
      'Shrine blessings now show their time left above your life orb, and the character sheet records your longest spree, imps caught and areas purged.',
    ],
  },
  {
    version: '0.10.0',
    date: '2026-11-09',
    notes: [
      'Every character has been redrawn: shaded, outlined and far more detailed, with faces, hands, boots and proper weapons.',
      'Your hero now wears what you equip. Quilted, leather, studded, mail, scale and plate armour each look different, as do caps, helms, great helms, circlets and round, heater, kite and tower shields. Magic, rare, set and unique weapons glow.',
      'Weapons swing properly: a wind-up over the shoulder, a strike, and a recovery. Bows are drawn with an arrow on the string.',
      'All monsters and bosses have new bodies, from the imps\' horns and tails to the Salt Colossus\'s crystal facets. Monsters that shared a body now look like themselves: Dust Jackals, Grave Golems, Glassbound Shades, Skarn, Karrik and the Embalmer all have their own look.',
      'Townsfolk got makeovers too, and hit flashes, chill, poison and charred corpses now tint the whole figure cleanly.',
    ],
  },
  {
    version: '0.9.1',
    date: '2026-11-09',
    notes: ['The stash no longer spills over your backpack. On narrow screens the backpack now sits below the stash instead.'],
  },
  {
    version: '0.9.0',
    date: '2026-11-08',
    notes: [
      'Act 2: The Glass Sea. Vhorza\'s fire did not die with her. Kill her and a caravan will carry you south to Tel Maresh, a new town at the edge of a desert melted to glass.',
      'Seven new areas with their own art, music and weather, from the Ashfall Road to the buried city of Imhara, plus four new quests and a story that changes what you thought you knew.',
      'Eleven new monsters with rules of their own. Burn the Embalmed Dead or they get back up. Look for the shadow to find the real Mirage Dancer. Kill the Noon Acolyte before she wards the rest.',
      'Four new bosses that change as you wound them, with attacks marked on the ground before they land.',
      'Sandstorms close in your vision, but monsters cannot see you as far either. Quicksand slows everything that walks through it.',
      'New gear for Act 2: new weapons and armor, eight uniques and a new set.',
      'Nightmare and Hell are harder, and the next difficulty now unlocks at the end of Act 2.',
    ],
  },
  {
    version: '0.8.2',
    date: '2026-11-08',
    notes: ['Rare items now land with a golden beam of light and their own chime, so they stand out from the rest of the loot.'],
  },
  {
    version: '0.8.1',
    date: '2026-11-08',
    notes: ['Loot you have no room for now hops back up with a dull thud when you try to pick it up.'],
  },
  {
    version: '0.8.0',
    date: '2026-11-08',
    notes: [
      'Four new item sets, one for each class: Cinderguard Battlegear (Reaver), Starweave Vestments (Arcanist), Thornstalker\'s Kit (Huntress) and Bonewright\'s Shroud (Necromancer).',
      'Wearing all four pieces of your class\'s set grants +2 to your class skills, on top of its 2- and 3-piece bonuses.',
      'Set pieces made for your class drop more often than the others.',
    ],
  },
  {
    version: '0.7.3',
    date: '2026-11-08',
    notes: ['New uniques: Ironwrath, a war axe for the Reaver (+2 Reaver skills), and Cryptkeeper\'s Shroud, armor for the Necromancer (+1 Necromancer skills).'],
  },
  {
    version: '0.7.2',
    date: '2026-11-08',
    notes: ['Skill bonuses for another class are now dimmed and marked "(no effect)" on items, so gear no longer looks better than it is.'],
  },
  {
    version: '0.7.1',
    date: '2026-11-08',
    notes: [
      'If an item only fits after moving things around, your backpack or stash now rearranges itself to make room.',
      'New Sort button on the backpack and stash packs everything neatly.',
    ],
  },
  {
    version: '0.7.0',
    date: '2026-11-08',
    notes: [
      'Potions no longer take up your backpack. Key 1 drinks health, 2 drinks mana and 3 drinks rejuvenation, and each draws from its own supply.',
      'Each key drinks the smallest potion that covers what you are missing, or the strongest if none does. Hover or long-press a slot to see what you are carrying.',
      'Your belt now sets how many potions of each type you can carry: 8 without one, up to 20. When you are full, better potions replace your weakest.',
      'Existing heroes are converted automatically and keep every potion they had in their belt and backpack. Potions in the stash stay there until you withdraw them.',
    ],
  },
  {
    version: '0.6.1',
    date: '2026-11-08',
    notes: [
      'Hollow Cave: once five or fewer creatures remain, the area name shows how many are left and the automap marks them in gold, wherever they are.',
      'Necromancer: the Raise Skeleton button shows how many skeletons you have against your maximum, and turns green when you are at the cap.',
    ],
  },
  {
    version: '0.6.0',
    date: '2026-11-07',
    notes: [
      'Heavier hits: critical strikes and huge blows land with a brief freeze frame and a jolt, and crit numbers pop up large in gold.',
      'Monsters die by how you killed them: frozen ones shatter (and leave no corpse), burned ones char and smoulder, lightning crackles over them, poison melts them into a puddle, and huge physical overkills burst apart.',
      'Bosses flash the screen in the colour of the attack they are about to unleash, and their deaths land with a long freeze, a white flash and a big shake.',
      'New Shake & flashes switch in the menu turns off shaking, flashes and freeze frames.',
    ],
  },
  {
    version: '0.5.0',
    date: '2026-11-07',
    notes: [
      'Music: a generated score for every area, from a lute by the camp fire to war drums in the Hellforge. Drums build as fights get heavier, and a heartbeat sets in when your life runs low.',
      'Ambient sound: crackling fires, wind, owls, cave drips, distant bells, rattling chains and whispers, and rumbles from deep below.',
      'Weather: falling ash and drifting embers in the Cinder Fields, leaves and fog in Gloomwood, drips and dust underground, a storm of embers in the Hellforge.',
      'The screen edges frost over when you are chilled, turn green when poisoned and pulse red near death.',
      'New Music and Weather effects switches in the menu.',
    ],
  },
  {
    version: '0.4.2',
    date: '2026-11-07',
    notes: [
      'Inventory: worn gear sits in its own Equipped box, apart from the Backpack.',
      'Selecting gear shows it side by side with what you wear in that slot, plus every stat that would change if you equip it (green for better, red for worse). Works in the inventory, at vendors and in the stash.',
    ],
  },
  {
    version: '0.4.1',
    date: '2026-11-07',
    notes: [
      'Item shortcuts on desktop: hover an item and press E to equip or unequip, U to use, S to sell, B to buy, D to drop, X to move between stash and inventory, or G to socket a gem (R equips a ring on the right hand).',
      'Right-click an item for its main action. Item buttons show their key.',
    ],
  },
  {
    version: '0.4.0',
    date: '2026-11-07',
    notes: [
      'New class: the Necromancer. Raise skeletons from corpses, shape a Grave Golem, curse foes with Mark of Frailty, detonate corpses and hurl bone.',
      'Ten new skills: Raise Skeleton, Bone Shards, Mark of Frailty, Skeletal Mastery, Bone Ward, Corpse Burst, Blight Nova, Grave Golem, Bone Lance and Bone Storm.',
      'New loot: Gravecaller\'s items (+1 Necromancer skills) and the unique wand Marrowcall.',
      'Boss kills now always include their promised magic items.',
    ],
  },
  {
    version: '0.3.0',
    date: '2026-11-07',
    notes: ['Tap the version number on the title screen to see what changed.'],
  },
  {
    version: '0.2.0',
    date: '2026-11-07',
    notes: [
      'Export / Import on the title screen: move heroes to another device with a save file or a copy/paste save code.',
      'The game version is shown on the title screen.',
    ],
  },
  {
    version: '0.1.0',
    date: '2026-11-03',
    notes: ['First release: three classes, seven areas, four bosses, Nightmare and Hell difficulties, hardcore mode.'],
  },
];
