# Strongest hero army strength and main hero army strength

Replaces `docs/features/strongest-hero-army.md`.

## Why

Kingdom army strength is a total. It does not show whether a player has one main army or
several small ones, or how the army of the hero who does the fighting grew over the game. Two
new charts in the Army category answer that.

## What the user sees

Two charts in Army, after Kingdom army strength and Best creature:

- **Strongest hero army strength:** per player and day, the hero army strength of the player's hero
  with the highest hero army strength that day. The tooltip names the hero, such as "Red: 48,210 (Cuthbert)".
- **Main hero army strength:** per player and day, the hero army strength of the player's *main
  hero*: the hero with the most experience that day. The tooltip names the hero. The line is marked on
  each day the main hero is a different hero from the day before.

Every chart can have a one-line description. It shows under the chart title, and in the PNG
export under the map name in the subtitle. Descriptions are short, one line at most. Main hero army strength's:

> Army strength of each player's most experienced hero.

Strongest hero army strength's:

> Each player's highest hero army strength.

Other charts get descriptions in later features.

The two charts read differently on purpose: when a hero gives their creatures to another hero
(a handover), Strongest hero army strength follows the creatures and Main hero army strength drops.

## Rules

- **Which heroes count:** the player's heroes on the map and in town garrisons. Not heroes in a
  prison, which have no owner. A hero freed from a prison counts from the day the player owns
  them, and can be the main hero at once.
- **Hero army strength:** a hero's army strength as the game counts it in kingdom army
  strength: kingdom army strength is the sum of every hero's army strength and the town
  garrisons' army strength. In the code, `Hero::army_strength`: scaled by attack and defense on the
  map, unscaled in a town garrison (`hero_army_strength` in `crates/h3save/src/stats.rs`). Town
  garrisons without a hero are not a hero army.
- **Main hero:** the hero with the most experience. Ties: the higher hero army strength, then the hero listed
  first in the save. Each day is decided from its own save; no pass over the whole game is needed.
- **Strongest hero:** the hero with the highest hero army strength. Ties: the hero listed first.
- **A player with no heroes** has 0 and no label, as other statistics.
- **Days without a save, and players out of the game:** empty, as for every other statistic.

## Approaches

1. **In the Rust data set, as player statistics with a label (chosen).** Same as Best creature:
   two entries in `PLAYER_STATS` with a label function giving the hero's name. Tested against
   real saves with `cargo test`; tooltips, PNG export and the remembered game handle labels already.
2. **In the frontend, from the hero series already in the data set.** No Rust change, but the
   only player charts not defined in Rust, tested against handmade data. Not chosen.
3. **Main hero as the strongest army, changing only after several days in a row.** Needs a pass
   over the whole game and a tuned number of days, shows real changes late, and mostly matches
   most experience. Not chosen.

## How it is built (decided)

- `crates/h3dataset/src/stats.rs`: two player statistics, `strongestHeroArmyValue` and
  `mainHeroArmyValue`, in group "Army", each with a label function returning the hero's name and no
  icon (no hero portraits yet).
- `StatInfo` gets an optional `description` (`null` when absent), shown by the page under the
  chart title and in the PNG subtitle. Only these two statistics get one in this feature.
- The change marks are drawn by the frontend where a player's label for Main hero army strength differs
  from the label on the day before. Two heroes with the same name (possible on custom maps)
  hide a change: accepted. Days without a save in between: compare with the last day that has
  a value.

## Left to the builder

- Where the selection helpers live (`Player` in `h3save`, or private functions in `stats.rs`).
- How the mark looks, as long as it reads in both themes and in the PNG.
- Where the description line sits in the chart header, within the existing layout.

## Tests

- Rust, against `kingdom_army_strength` saves: Strongest hero army strength equals the hero's
  value in `info.txt`, on the map and in a garrison (such as 5142 for Green in
  `[hotseat] 112`, and 6629 in `[hotseat] 115` with the hero in garrison).
- Rust unit tests of the selection: most experience wins over a larger army; ties by army, then
  by order; garrison heroes count; no heroes gives 0 and no label.
- Rust, against `long_game`: the main hero of each player on a few days, and one day where a
  main hero gives their creatures to another hero (to be found in the saves; Green's kingdom army
  strength drop from day 45 to 46 is a candidate): Strongest hero army strength follows the
  creatures, Main hero army strength stays with the experienced hero.
- Web unit tests: the description in the header and PNG subtitle; the change marks from labels,
  including across a day without a save.
- Browser test: both charts in Army, the hero name in the tooltip, the description shown.

## Non-goals

- Hero portraits (see Heroes as in game, `docs/features/hero-viewer.md`).
- Garrison strength: in More Army and Kingdom charts.
- Descriptions for the other charts.
