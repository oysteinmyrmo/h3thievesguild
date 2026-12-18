# Income charts

Replaces `docs/features/charts-needing-save-data.md`. Of its four items, only income is kept:
creature tiers and total resource value in gold were dropped, and there are no Factory or
Bulwark artifacts (see `2026-12-17-artifact-charts-design.md`).

## Why

Gold and resources held say little about a player's economy: they drop whenever the player
spends. Daily income shows how strong the economy is and how it grows: towns built up, mines
taken, Estates learned. It is the chart most wanted of those still open, and the largest: most
of what it needs is not read from the save yet.

## What the user sees

Two charts in Economy, after Gold and Resources:

- **Gold income:** each player's gold per day. The tooltip breaks it down by source, such as
  "Red: 12,370 · Towns 9000 · Mines 2000 · Artifacts 750 · Estates 500 · Specialties 0 ·
  Kobolds 120".
- **Resource income:** the sum of each player's daily income of the ticked resources, with the
  same six checkboxes as the Resources chart (wood, mercury, ore, sulfur, crystal, gems; see
  `2026-12-16-resource-checkboxes-design.md`). The tooltip lists each ticked resource with its
  picture and its sources.
- **In-game handicap:** a player with a handicap is marked wherever the player is named on
  these charts, such as "Red (handicap 15%)". The tooltip shows the handicap's deduction as a
  source of its own, such as "Handicap −1850".
- Descriptions (as in the hero army charts spec): "Gold earned per day, from every source."
  and "Resources earned per day, from every source."

## What counts as income (HotA)

Only what a player gets every day. Values are HotA's and kept in one table, so other versions
can be added later.

| Source | Per day |
|---|---|
| Halls | Village Hall 500, Town Hall 1000, City Hall 2000, Capitol 4000 gold |
| Mines (owned) | Sawmill 2 wood; Ore Pit 2 ore; Crystal Cavern 1 crystal; Gem Pond 1 gems; Alchemist's Lab 1 mercury; Sulfur Dune 1 sulfur; Gold Mine 1000 gold |
| Resource Silo | Castle, Necropolis, Stronghold, Fortress, Bulwark: 1 wood and 1 ore. Rampart, Factory: 1 crystal. Tower: 1 gems. Inferno, Conflux: 1 mercury. Dungeon, Cove: 1 sulfur |
| Grail building | 5000 gold, any town type |
| Artifacts (worn by a hero the player owns) | Endless Purse of Gold 500, Endless Bag of Gold 750, Endless Sack of Gold 1000; Golden Goose 7000 in all (it holds the three); Inexhaustible Cart of Lumber / of Ore 1 wood / 1 ore; Everflowing Crystal Cloak 1 crystal; Eversmoking Ring of Sulfur 1 sulfur; Ring of Infinite Gems 1 gems; Everpouring Vial of Mercury 1 mercury; Cornucopia 4 each of mercury, sulfur, crystal and gems |
| Estates (per hero) | Basic 250, Advanced 500, Expert 1000 gold |
| Lord Haart's specialty | his Estates income × (1 + 0.05 × level) |
| Gold specialty | 350 gold: Aine, Bertram, Caitlin, Clavius, Damacon, Gelare, Grindan, Jenova, Leena, Nagash, Octavia, Vehr |
| Resource specialty | 1 per day: Rissa mercury; Calid sulfur; Sephinroth and Andal crystal; Saurug gems |
| Kobolds, Kobold Foremen | 1 gold each, in heroes' armies and town garrisons |
| In-game handicap | 15% or 30% off income, each amount rounded down (Handicap page: 10 → 8 / 7) |

Sources: the Heroes 3 wiki pages Halls, Mine, Resource Silo, Grail, Golden Goose, Cornucopia,
Estates, Lord Haart, Hero specialty, List of heroes, Kobold and Kobold Foreman, Handicap. The
specialty list was checked against List of heroes: no hero is missing, none gives wood or ore,
and only Haart's grows with level.

**Rules the test saves settle** (the wiki does not say):

- How Haart's bonus is rounded.
- Whether the handicap reduces Estates and Kobold gold, and whether it rounds per source or on
  the total.
- Capitol: a captured Capitol becomes a City Hall if the new owner already has one (wiki). What
  happens to it when the owner then loses the original Capitol town.
- Whether a hero in a town garrison or in a prison counts (assumed: garrison yes, prison no, as
  for army strength).

**Left out:** weekly or random income: Mystic Pond, Treasury, Windmill, Water Wheel, Mystical
Garden, Derrick, Prospector, Warehouse, Crystal Dragons; one-off pickups; trading. The Factory's
Bank, whose loan takes 500 gold a day for 5 days from a town, is left out at first; its days
will differ from the Kingdom Overview.

## Approaches

1. **Read the save first, chart last (chosen).** Three save-reading steps, each with its own
   test saves and tests, each merged on its own: town buildings, mine owners, in-game
   handicap. Then the income rules in Rust, then the charts. The charts are never shown with
   part of the income missing. If one step stalls, the others are still merged and useful.
2. **Chart early, add sources as they are read.** Would show a fifth of the real income for
   weeks, without towns and mines. Not chosen.
3. **Find the game's own income figure in the save.** Nothing suggests it is stored. Not
   planned around; step 1 keeps an eye open for it.

## How it is built (decided)

Each step is its own branch and merge, with tests that fail first.

1. **Town buildings** (`h3save`): which buildings each town has, at least the hall level,
   Resource Silo and Grail building. Where they are in the town record is found with the test
   saves below; `docs/save-format.md` is updated.
   The Mage guilds spec found a likely place: 3 × u64 at offset 89 after the town's name,
   "probably the buildings built and allowed" (`2026-12-18-mage-guilds-design.md`). Whichever
   of the two features is built first reads the buildings for both.
2. **Mines** (`h3save`): every mine on the map with its type, position and owner. The map
   objects are in the part of the save before the player records ("map objects, mines,
   dwellings and their owners", `docs/save-format.md`), not read today. The test saves list
   every mine's position, so the mines can be found in the data by position and type.
   Once the parser reads through the map objects, the hero array starts at a known position.
   Find it there instead of scanning every byte (`find_heroes`, `crates/h3save/src/savefile.rs`,
   about 40 ms per save today); keep the scan only as a fallback for saves the reader can't
   follow.
3. **In-game handicap** (`h3save`): each player's handicap level.
4. **Income rules** (`h3dataset`): per player and day, the income per resource, split by
   source, from steps 1 to 3 and what is already read (heroes, secondary skills, artifacts,
   armies, garrisons). The HotA values above in one table. Rust gives the finished numbers; the
   frontend only sums the ticked resources and draws.
5. **Charts** (frontend): the two charts, tooltips and the handicap mark.

## Test saves

Each folder in `test_data/`, as today: the map (`.h3m`), the saves, and an `info.txt` that says
what is where. **For every save, a screenshot of the Kingdom Overview, or its daily income
written into `info.txt`, per player**: the game's own number is what the tests check against.
The map should be small, and one save per day where a change is to be seen.

### `town_buildings`

- One town of each type: Castle, Rampart, Tower, Inferno, Necropolis, Dungeon, Stronghold,
  Fortress, Conflux, Cove, Factory, Bulwark.
- Halls: towns with only a Village Hall, with Town Hall, with City Hall, and one Capitol per
  player. A hall upgraded between two saves (day 1 to 2).
- Resource Silo in every town type, and towns without one.
- The Grail building in one town (place the Grail in the editor, or start with it built).
- `info.txt`: for each town, its name, type, owner, position, and buildings.

### `capitol_capture`

- Day 1: Red and Blue each have a town with a Capitol.
- A later save: Red captures Blue's Capitol town (expected to show a City Hall).
- A later save: Blue (or a third player) takes Red's original Capitol town. Does Red's
  captured town become a Capitol again?

### `mines`

- Each mine type: Sawmill, Ore Pit, Crystal Cavern, Gem Pond, Alchemist's Lab, Sulfur Dune,
  Gold Mine; and an Abandoned Mine.
- Owned by different players, and some unowned. At least one on the underground level.
- Two mines of the same type with different owners, and two next to each other.
- A save where a mine changes owner between two days (flagged by another player's hero).
- `info.txt`: every mine's type, position (x, y, level), and owner in each save.

### `handicap`

- Players with no handicap, 15% and 30% (set when starting the game).
- Each player with the same towns, mines and heroes, so the deductions compare directly.

### `income_heroes`

- Every gold specialist (Aine, Bertram, Caitlin, Clavius, Damacon, Gelare, Grindan, Jenova,
  Leena, Nagash, Octavia, Vehr) and every resource specialist (Rissa, Calid, Sephinroth, Andal,
  Saurug), spread over the players.
- Estates at Basic, Advanced and Expert on ordinary heroes.
- Lord Haart with Basic, Advanced and Expert Estates, and at two levels far apart (to see the
  rounding).
- A hero in a town garrison, and a hero in a prison, both with a gold specialty or Estates.
- `info.txt`: each player's heroes, their specialty, Estates level and hero level.

### `income_artifacts`

- Endless Purse, Bag and Sack of Gold, each alone on a hero; two of the same on one hero; the
  Golden Goose assembled.
- Inexhaustible Cart of Lumber, Inexhaustible Cart of Ore, Everflowing Crystal Cloak,
  Eversmoking Ring of Sulfur, Ring of Infinite Gems, Everpouring Vial of Mercury; and the
  Cornucopia assembled.
- One income artifact in a hero's backpack, not worn (expected: no income).
- `info.txt`: which hero wears what, and where.

### `income_kobolds`

- Kobolds and Kobold Foremen in a hero's army, in a town garrison, and both.
- With and without a handicap, to see whether it reduces Kobold gold.

### Whole-game check

- `long_game` once all the above pass: income per player per day agrees with the Kingdom
  Overview screenshots for a few days the user takes (no daily screenshots needed).

## Calls I made (check these)

- The Resource income chart shares the Resources chart's ticked resources, so ticking ore
  shows ore on both.
- The breakdown groups: Towns (halls), Mines, Resource Silos, Grail, Artifacts, Estates (with
  Haart), Specialties, Kobolds, Handicap.
- An income artifact only counts when worn, not in the backpack.
- Prison heroes do not count; garrison heroes do (to be confirmed by the saves).
- HotA 1.7 and 1.8 are taken to have the same income rules.

## Left to the builder

- Where buildings, mines and handicap are in the save, found with the test saves.
- The data set's shape for the breakdown.

## Non-goals

- Weekly and random income (above).
- Income rules of other versions than HotA.
- Creature tiers, and total resource value in gold: dropped.
