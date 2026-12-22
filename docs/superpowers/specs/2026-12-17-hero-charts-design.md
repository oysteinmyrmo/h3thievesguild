# Hero charts

Replaces `docs/features/hero-charts.md`. Built after
[Strongest hero army strength and main hero army strength](2026-12-16-hero-army-charts-design.md),
whose main hero rule it uses.

## Why

The data set already has each hero's level, experience, primary skills and hero army strength per
day, but nothing shows them. Comparing heroes, and above all each player's main heroes, shows
who had the strongest heroes and when.

The main hero's movement points each day show how far the player's main army could reach, which
Logistics, artifacts, stables and slow creatures change. And the automatic main hero (the most
experienced) is not always the hero the player thinks of as their main hero, so the user can
choose it per player.

## What the user sees

A new **Heroes** category with its own view:

```
Heroes · Statistic: [Experience ▾]

Red     [✓★Cuthbert] [ Sanya ] [ Rion ] [ Loynis ] …          ⟶ scrolls
Blue    [✓★Derek ] [ Coronius ] [ Alagar ] …
Orange  [✓★Arlach] [✓★Tazar] [ Orrin ] [ Lord Haart ] … (14)
…
┌──────────────────────────────────┐ ┌─ Day 51 ──────── [‹ Prev] [Next ›] ┐
│ one line per ticked hero, in the │ │ ★Cuthbert (Red)   level 21, exp …  │
│ owner's colour, the hero's name  │ │ ★Arlach (Orange)  level 19, exp …  │
│ at the end of the line           │ │ Tazar (Orange)    not in play      │
└──────────────────────────────────┘ └────────────────────────────────────┘
```

- **Statistic picker:** level, experience, attack, defense, spell power, knowledge, hero army
  strength, movement points. The hero statistic "Army strength" is renamed **Hero army strength**.
- **Hero chips:** one row per player, scrolling sideways when it does not fit. A chip is a hero
  the player owned on at least one day. Tick a chip to draw that hero's line. Within a row,
  starred heroes come first, then by the highest experience the hero reached. The order is
  worked out once for the whole game and never changes while stepping through the days.
- **Stars:** a star marks every hero who was the player's main hero (most experienced, as in
  Main hero army strength) on at least one day. Usually one to three per player. For a player
  whose main hero is chosen (below), only the chosen hero has a star.
- **At first,** the starred heroes are ticked.
- **The chart:** one line per ticked hero, in the colour of the hero's owner on each day, with
  the hero's name at the end of the line and in the tooltip. A hero has values only on days a
  player owns them: a hero freed from a prison on day 6 and lost on day 23 has a line from day
  6 to day 23 and nothing else. A hero defeated and later hired by another player is drawn in
  the new owner's colour from then on. Days without a save are empty, as on other charts.
- **The day panel:** beside the chart on wide screens, below it on narrow ones. Previous and
  Next step one day; it starts on the last day. One row per ticked hero, in the same order as
  the chips on every day, so a hero's row never moves; a hero not in play keeps their row. Each
  row: name, owner, level,
  experience, attack, defense, spell power, knowledge, hero army strength and movement points
  that day, or "not in play" when no player owns the hero that day. A day without a save says so.
- **Remembered per game,** with the game, like player names: the ticked heroes and the
  statistic.
- **Display options:** the X-axis option applies. The percentage stacked area view does not
  apply to heroes and is not offered in this view. Hidden players' heroes are not drawn.
- **PNG export** of the shown chart works, titled with the statistic. Export all is unchanged:
  player charts only.

## Main hero movement points and choosing main heroes (added 2026-12-21)

- **Main hero movement points:** a new player chart in the Army category, after Main hero army
  strength. Per player and day, the main hero's movement points at the start of the day, as the
  save records them (`movement_total` in `h3save`'s `Hero`), in the game's own units. The hero
  is named in the tooltip, and changes of main hero are marked, both as on Main hero army
  strength. Description: "Movement points of each player's main hero at the start of the day."
- **Movement points** is also a hero statistic, so the Heroes view and its day panel show it
  for any hero.
- **Choosing main heroes:** a "Main heroes…" button beside "Name players…" opens a dialog with
  one dropdown per player: "Most experienced (automatic)", the default, or any hero the player
  owned on at least one day, by name. The choice is one hero for the whole game: a player
  having more than one main hero is rare.
- **What a choice changes,** for that player only:
  - Main hero army strength and Main hero movement points follow the chosen hero on every
    day: the hero's values on days the player owns them, nothing on other days (a gap, as on
    a day without a save), 0 on the day the player is out, as every player chart. No change
    marks, since the hero never changes.
  - The Heroes view stars only the chosen hero, and ticks it at first.
  - The descriptions stay as they are; the tooltip names the hero.
- **Remembered per game,** with the game, like player names. Going back to "Most experienced
  (automatic)" restores the automatic main hero.

```
Main heroes
  Red     [Most experienced (automatic) ▾]
  Blue    [Derek                        ▾]
  Orange  [Most experienced (automatic) ▾]
                                [Cancel] [Save]
```

## Approaches

1. **The data set records each player's main hero per day; the page stars from that
   (chosen).** One rule, in Rust, tested against `long_game`, shared with Main hero army strength,
   so stars and that chart always agree.
2. **The page works out the stars from each hero's experience.** No Rust change, but the rule
   and its tie-breaks written twice. Not chosen.

## How it is built (decided)

- **Rust:** `PlayerSeries` gets `mainHero`: per day, the hero ID of the player's main hero, or
  `null` (no save, out of the game, or no heroes). Same rule and tie-breaks as Main hero army
  strength. The hero statistic `armyStrength` is renamed to "Hero army strength" (display name; the
  ID may stay).
- **Rust, added 2026-12-21:** a hero statistic `movement` ("Movement points", group "Hero") from
  `movement_total`; a player statistic `mainHeroMovement` ("Main hero movement points", group
  "Army", with the description above and the hero's name as label), using the same main hero
  rule.
- **Frontend, added 2026-12-21:** the main hero choice is a display choice, like player names.
  For a player with a chosen hero, the page builds that player's rows of `mainHeroArmyValue`
  and `mainHeroMovement` (values and labels) and their stars from the chosen hero's
  `HeroSeries` (`armyStrength`, `movement` and `owner`), instead of from Rust's automatic ones.
  The rule for picking the automatic hero stays in Rust only.
- **Frontend:** everything else. The Heroes view is separate from the player chart view; the
  player chart code is not reshaped for it.

## Left to the builder

- The look of the chips, stars and day panel, in both themes and at narrow widths.
- The look of the Main heroes dialog, following the Name players dialog.
- How the line colour changes on an owner change.

## Tests

- Rust: `mainHero` per player and day in `long_game` agrees with the label of Main hero army
  strength on every day; `null` on days without a save and after a player is out.
- Rust: `movement` for Orrin and Valeska in `test_data/movement` matches the save;
  `mainHeroMovement` in `long_game` is the `movement` of the hero named by Main hero army
  strength's label on every day.
- Web unit tests: stars from `mainHero`; chip order, the same on every day; values only on owned days; the day panel's
  values and "not in play"; remembering the ticked heroes per game and cleaning them from
  storage (unknown hero IDs dropped).
- Web unit tests: with a chosen main hero, the player's Main hero army strength and movement
  rows are the chosen hero's values, with gaps on days the player does not own the hero and
  no change marks; other players are unchanged; "Most experienced (automatic)" gives Rust's
  rows back; a remembered hero ID the game does not have is dropped (automatic).
- Browser test: choosing a main hero in the dialog changes Main hero army strength's tooltip
  to that hero's name, and survives a reload.
- Browser test: the Heroes category, ticking a chip draws a line, the starred heroes are ticked
  at first, Previous and Next change the day panel.

## Non-goals

- Artifacts, secondary skills and creatures in the day panel: those come with Heroes as in game
  (`docs/features/hero-viewer.md`), which builds on this panel.
- Hero portraits.
