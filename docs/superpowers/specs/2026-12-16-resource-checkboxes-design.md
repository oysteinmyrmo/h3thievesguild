# Choose resources with checkboxes (Economy)

Replaces `docs/features/resource-checkboxes.md`.

## Why

One chart per resource is six charts to step through in Economy. Ticking the resources to see
in one chart is quicker and more flexible, and lets the user add up resources of about the same
worth, such as wood and ore, or the four rare ones.

## What the user sees

- **Gold** keeps its own chart. Its tooltip shows the gold picture with each player's value,
  the same way.
- The Wood, Mercury, Ore, Sulfur, Crystal and Gems charts become one **Resources** chart, where
  they were in Economy, right after Gold.
- Above the chart, a row of six checkboxes, one per resource, each with the resource's picture
  and name, in the game's order: wood, mercury, ore, sulfur, crystal, gems. All are ticked at
  first.
- The chart shows, per player, the **sum of the ticked resources**. With one box ticked it is
  that resource's chart as today.
- **The tooltip shows only the ticked resources**: per player the total, then one row per
  ticked resource with its picture and count, the same way Best creature shows its creature's
  picture. A ticked resource the player has none of shows 0. Unticked resources are not shown.
- With no box ticked, the chart says "Tick a resource to show it".
- The percentage stacked area view works on the sum.
- The ticked boxes are remembered with the display options, between visits and for every game.
- **PNG export:** the title names the ticked resources, such as "Resources: wood, ore". Export
  all charts exports the Resources chart once, with the ticked resources. With no box ticked,
  export all leaves it out, and exporting the chart alone is not offered.

## Approaches

1. **Sum of the ticked resources (chosen).** One box gives today's chart; wood and ore, or the
   rare four, are meaningful totals. Ticking cheap and rare ones together adds unlike things;
   the tooltip's breakdown shows what went in.
2. **One resource at a time, picked with buttons.** No mixed units, but no totals. Not chosen.
3. **A line per ticked resource for one player.** Loses comparing players, which every other
   chart does. Not chosen.

A total in gold, with exchange rates for the rare resources, stays in *Charts that need more of
the save read first*.

## How it is built (decided)

- **No Rust change.** The data set keeps its six per-resource statistics; the sum is computed in
  the frontend.
- **A chart that exists only in the frontend.** The page's chart list (categories, Previous and
  Next, export all) replaces the six resource statistics with the one Resources chart. It is the
  first chart not defined by the data set.
- **Pictures:** downloaded from the Heroes 3 wiki, kept as WebP, unchanged:
  - [Resource_wood.webp](https://heroes.thelazy.net/images/3/39/Resource_wood.webp)
  - [Resource_mercury.webp](https://heroes.thelazy.net/images/3/35/Resource_mercury.webp)
  - [Resource_ore.webp](https://heroes.thelazy.net/images/3/33/Resource_ore.webp)
  - [Resource_sulfur.webp](https://heroes.thelazy.net/images/d/d9/Resource_sulfur.webp)
  - [Resource_crystal.webp](https://heroes.thelazy.net/images/5/56/Resource_crystal.webp)
  - [Resource_gem.webp](https://heroes.thelazy.net/images/f/f0/Resource_gem.webp)

  - Gold: `Resource_gold.webp` from the same wiki; the builder finds its address on the wiki.

  Stored in `web/public/assets/resources/` as `gold.webp`, `wood.webp`, `mercury.webp`, `ore.webp`,
  `sulfur.webp`, `crystal.webp` and `gems.webp` (named after the statistic IDs), with a
  `SOURCE.md` saying where they come from and that they are not ours, as
  `web/public/assets/creatures/SOURCE.md` does. Shown at the same size as the creature
  pictures in the tooltip.
- The ticked resources are part of `ChartOptions`, cleaned from storage like the other options:
  unknown names dropped; a missing value means all ticked.

## Left to the builder

- The exact look of the checkbox row, in both themes and at narrow widths.
- How the frontend-only chart fits into the chart list code.

## Tests

- Web unit tests: the sum for a player and day, with some boxes ticked; days without a save
  and players out of the game stay empty; the tooltip lists only the ticked resources, in
  order, with their pictures; the PNG title; cleaning the stored choice.
- Browser test: the Resources chart in Economy after Gold and no single-resource charts; ticking
  and unticking boxes changes the table behind the chart; the tooltip shows only ticked
  resources; no box ticked shows the message; the choice is remembered after a reload.

## Non-goals

- A total value in gold.
