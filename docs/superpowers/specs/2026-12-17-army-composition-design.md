# Army composition

Replaces `docs/features/army-composition.md`.

## Why

Kingdom army strength is one number. The creatures behind it show what a player actually has: a
few Archangels or a horde of Pikemen, and how far up the dwellings they are. Seeing every
player's army side by side on the same day shows who is ahead, and in what.

## What the user sees

A new entry, **Army composition**, last in the Army category, after the charts. Previous and Next
and the category list reach it as they reach the charts. It is not a chart: the X-axis and chart
type options do not apply to it, and it has no PNG export.

```
Army composition                                   Day 51   [‹ Prev] [Next ›]

Red                    Blue                    Orange              Green
[img] Archangel     7  [img] Gold Dragon    4  [img] Titan     3   Vanquished
[img] Champion     13  [img] Dendroid S.   21  [img] Naga Q.  12
[img] Crusader     40  [img] Unicorn       18  …
…                      …
[img] Pikeman     310  [img] Centaur      140
```

- **One column per player**, headed by the player's name in the player's colour, in the same
  order as the chart legend. Players hidden in the legend are left out.
- **Each row** is one creature type the player has that day: its picture, name and count, the
  counts of all the player's heroes and town garrisons added up.
- **Order:** by the creature's AI value per creature, highest first; then by count, highest
  first.
- **Every creature is shown.** There is no cut-off; columns grow down the page as needed.
- **Vanquished:** from the day a player is out of the game, the column shows "Vanquished".
- A player in the game with no creatures shows an empty column with "No creatures".
- **The day stepper** works like the day panel of the hero charts: Previous and Next, starting
  on the last day; days without a save are skipped.

## Approaches

1. **Rust produces the finished lists (chosen).** Each player gets, per day, the list of
   creatures with name, picture and count, already sorted. The page only draws. This is how
   Best creature works today: Rust owns creature names, values and pictures. Battles can later
   compare the same lists day to day in Rust. The data is small (about 63 days × 8 players × 20
   creature types for `long_game`).
2. **Rust produces raw counts, the page sorts.** The page would need its own copy of every
   creature's value: two tables to keep in step. Not chosen.
3. **Rust computes one day when asked.** A WebAssembly call per day change. Only worth it for
   large data, which this is not, and it would mean keeping the parsed saves in memory and a
   second way to get data out of WebAssembly. Not chosen.

## How it is built (decided)

- **Rust, `h3save`:** a way to get a player's creatures and counts over all their heroes and
  town garrisons, with the same sources as `Player::kingdom_army_strength`
  (`crates/h3save/src/player.rs`): every hero the player owns plus every town garrison. A hero
  standing in a garrison is counted once; prison heroes are not counted. Stacks of the same
  creature are added up; empty slots are left out.
- **Rust, `h3dataset`:** `PlayerSeries` gets `creatures`: one entry per day, `null` on days
  without a save and from the day the player is vanquished; otherwise a list (empty if the
  player has no creatures) of `{ name, icon, count }`, sorted as above. `name` and `icon` are as
  for Best creature: the parser's creature name, and the picture path such as
  `creatures/BlackDragon` (`assets/creatures/BlackDragon.png`, already in the site).
- **Unknown creatures** are not handled specially. Every creature in a save should be known; an
  unknown one is a parser bug, caught by the test below.
- **Frontend:** the Army composition view and its place in the Army category. The player chart
  code is not reshaped for it.

## Calls I made (check these)

- Ties in value and count are broken by the creature's ID, so the order never changes between
  loads.
- The day stepper shows the day the way the X-axis setting does (day number or month-week-day),
  though the X-axis option itself is not offered on this entry.
- The day shown is not shared with the hero charts' day panel; each starts on the last day.
- Export all skips Army composition.
- A player with no creatures shows "No creatures" rather than an empty column with no text.

## Left to the builder

- The look of the columns, in both themes, and how they wrap or scroll when eight players do not
  fit across the screen (the phone layout comes later as its own feature).
- How a non-chart entry joins the category list and Previous and Next in the frontend.

## Tests

- Rust, `creatures` saves: each player's might hero has the town's non-upgraded creatures of
  levels 1 to 7, with count equal to level, and the magic hero the upgraded ones
  (`test_data/creatures/info.txt`); the lists match, sorted by value.
- Rust, `kingdom_army_strength` saves: town garrisons are counted, and the hero in a garrison
  (day 115) is counted once.
- Rust, `bulwark` and `factory` saves: every creature in every list has a known name (no
  `Creature(n)`), so new creatures are covered.
- Rust, `long_game`: `null` on days without a save and from the day a player is vanquished;
  no creature appears twice in one list.
- Web unit tests: the columns follow the legend order and hidden players; "Vanquished" and "No
  creatures"; the stepper skips days without a save.
- Browser test: Army composition is reached from the Army category with Next, shows a column per
  player with pictures, and Previous changes the day.

## Non-goals

- Splitting the creatures by hero or by town: that comes with Heroes as in game
  (`docs/features/hero-viewer.md`).
- Army values or strength in this view: the charts show those.
- Losses between days: that is Battles (`2026-12-17-battles-design.md`), which builds on this data.
