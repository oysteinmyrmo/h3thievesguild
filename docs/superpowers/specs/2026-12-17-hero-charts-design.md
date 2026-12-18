# Hero charts

Replaces `docs/features/hero-charts.md`. Built after
[Strongest hero army strength and main hero army strength](2026-12-16-hero-army-charts-design.md),
whose main hero rule it uses.

## Why

The data set already has each hero's level, experience, primary skills and hero army strength per
day, but nothing shows them. Comparing heroes, and above all each player's main heroes, shows
who had the strongest heroes and when.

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
  strength. The hero statistic "Army strength" is renamed **Hero army strength**.
- **Hero chips:** one row per player, scrolling sideways when it does not fit. A chip is a hero
  the player owned on at least one day. Tick a chip to draw that hero's line. Within a row,
  starred heroes come first, then by the highest experience the hero reached. The order is
  worked out once for the whole game and never changes while stepping through the days.
- **Stars:** a star marks every hero who was the player's main hero (most experienced, as in
  Main hero army strength) on at least one day. Usually one to three per player.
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
  experience, attack, defense, spell power, knowledge and hero army strength that day, or "not in
  play" when no player owns the hero that day. A day without a save says so.
- **Remembered per game,** with the game, like player names: the ticked heroes and the
  statistic.
- **Display options:** the X-axis option applies. The percentage stacked area view does not
  apply to heroes and is not offered in this view. Hidden players' heroes are not drawn.
- **PNG export** of the shown chart works, titled with the statistic. Export all is unchanged:
  player charts only.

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
- **Frontend:** everything else. The Heroes view is separate from the player chart view; the
  player chart code is not reshaped for it.

## Left to the builder

- The look of the chips, stars and day panel, in both themes and at narrow widths.
- How the line colour changes on an owner change.

## Tests

- Rust: `mainHero` per player and day in `long_game` agrees with the label of Main hero army
  strength on every day; `null` on days without a save and after a player is out.
- Web unit tests: stars from `mainHero`; chip order, the same on every day; values only on owned days; the day panel's
  values and "not in play"; remembering the ticked heroes per game and cleaning them from
  storage (unknown hero IDs dropped).
- Browser test: the Heroes category, ticking a chip draws a line, the starred heroes are ticked
  at first, Previous and Next change the day panel.

## Non-goals

- Artifacts, secondary skills and creatures in the day panel: those come with Heroes as in game
  (`docs/features/hero-viewer.md`), which builds on this panel.
- Hero portraits.
