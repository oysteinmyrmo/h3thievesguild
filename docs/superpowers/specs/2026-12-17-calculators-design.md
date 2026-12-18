# Calculators

Replaces `docs/features/calculators.md`.

## Why

Players work things out before and during a game that the game itself does not tell them, or
only when a hero is standing in the right place. A Calculators section gathers such tools in
the same site as the charts, used with the game running beside it.

## What the user sees

- The sidebar's "Calculators" entry, today disabled with "Coming soon"
  (`web/src/components/Sidebar.svelte`), opens the section once the first calculator is built.
- `#/calculators` lists the calculators; each has its own address, such as
  `#/calculators/handicap`, so it can be bookmarked. The router today knows only
  `#/calculators` (`web/src/lib/router.svelte.ts`).
- Calculators need no loaded game.
- Calculators are used next to a running game, often on a phone, so each is built to work on
  narrow screens from the start.

## The calculators, in the order they are built

Each gets its own spec when its turn comes.

1. **Handicap:** each player's starting resources before a game, from their handicap. A port of
   the Handicap tool in homm3webtools (https://github.com/stephensheehy/homm3webtools).
2. **Movement:** movement points and turns for a route the hero cannot click to, such as "dirt
   road, 8 straight and 6 diagonal sections", or across terrain without roads, with Logistics,
   Pathfinding, artifacts, stables and so on.
3. **Unit damage:** like https://dusanmilosavljevic1624.github.io/homm3-calc/, but quicker to use.
4. **Spell damage:** shares the hero and target inputs with unit damage.
5. **Guard strength** from the value of the treasure behind it, and whatever else from
   https://www.heroes3assist.com/ is wanted.
6. **Mage guild research odds:** the chance to roll a given spell when researching, by town
   type. Built after Mage guilds and spell research, whose spec holds the research rules.

## How it is built (decided)

- The rules of every calculator are in Rust, exposed through WebAssembly, with their tests in
  Rust. The page takes the inputs and shows the results.
- homm3-calc and heroes3assist are sources of ideas and rules, not of code or pictures.

## Calls I made (check these)

- The Calculators entry stays "Coming soon" until the first calculator ships, and then lists
  only built calculators; no "coming soon" entries for the rest.
- A calculator's inputs are remembered in the browser between visits, as the display options
  are, unless its own spec says otherwise.
