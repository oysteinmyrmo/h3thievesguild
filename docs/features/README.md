# Feature requests

Features planned for Thieves' Guild, in the order they are to be built. Each has its own file
with a short spec: what it is for, how it behaves, where its data comes from, how it is tested,
and what is still open. Once a feature's spec is refined, the refined design is in
`docs/superpowers/specs`, its old file here is deleted, and the list links to the design.

Every feature is built on its own branch, with tests that pass in every commit (Rust, web unit
tests, and the browser tests in Chromium, Firefox and WebKit). Once a feature is merged, delete
its file and add a line for it under Done. To add a feature, write its file and put it where it
fits in the order below.

## Planned

1. [Hero charts](../superpowers/specs/2026-12-17-hero-charts-design.md)
2. [Battles](../superpowers/specs/2026-12-17-battles-design.md)
3. [Calculators](../superpowers/specs/2026-12-17-calculators-design.md), each its own spec in turn:
   1. [Handicap](../superpowers/specs/2026-12-17-handicap-calculator-design.md) (built)
   2. Movement
   3. Unit damage
   4. Spell damage
   5. Guard strength
   6. Mage guild research odds (after Mage guilds and spell research)
4. [Phone layout](phone-layout.md) (low priority, but every feature keeps narrow screens in mind)
5. [Income charts](../superpowers/specs/2026-12-18-income-charts-design.md)
6. [Mage guilds and spell research](../superpowers/specs/2026-12-18-mage-guilds-design.md)
7. [Heroes as in game](hero-viewer.md) (long term)
8. [Map and replay](map-replay.md) (long term, last)

## Done

- Hosting on GitHub Pages, deployed from main ([hosting.md](hosting.md) has the one-time setup).
- Best creature (Army category, with the creature's picture and name in the tooltip).
- Map explored (Map category, from the fog of war).
- One large chart at a time, chosen by category, with Previous and Next.
- Light and dark theme setting.
- Percentage stacked area view.
- PNG export of one chart or all charts.
- Day number or month-week-day on the x-axis.
- Player names.
- HotA 1.7 saves.
- Calculators section, with the Handicap calculator (a port of homm3webtools, with the in-game
  handicap and its rounding fixed).
- Strongest and main hero army strength (Army), with the hero named and the main hero's changes
  marked; chart descriptions.
- Resources chart (Economy): tick the resources to sum, with pictures in the tooltips.
- Artifact charts (Artifacts): value, count and best artifact over the ticked classes, with pictures.
- Army composition (Army): every player's creatures for a day, side by side.
