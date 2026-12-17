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

1. [Strongest and main hero army strength (Army)](../superpowers/specs/2026-12-16-hero-army-charts-design.md)
2. [Choose resources with checkboxes (Economy)](../superpowers/specs/2026-12-16-resource-checkboxes-design.md)
3. [Artifact charts](../superpowers/specs/2026-12-17-artifact-charts-design.md)
4. [Hero charts](../superpowers/specs/2026-12-17-hero-charts-design.md)
5. [Army composition](../superpowers/specs/2026-12-17-army-composition-design.md)
6. [Battles](../superpowers/specs/2026-12-17-battles-design.md)
7. [Load saves by drag and drop](drag-and-drop.md)
8. [Calculators](calculators.md)
9. [Phone layout](phone-layout.md) (low priority, but every feature keeps narrow screens in mind)
10. [Charts that need more of the save read first](charts-needing-save-data.md)
11. [Mage guilds and spell research](mage-guild.md)
12. [Housekeeping](housekeeping.md)
13. [Heroes as in game](hero-viewer.md) (long term)
14. [Map and replay](map-replay.md) (long term, last)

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
