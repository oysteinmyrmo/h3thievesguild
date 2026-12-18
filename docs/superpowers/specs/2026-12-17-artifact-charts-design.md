# Artifact charts

Replaces `docs/features/army-and-kingdom-charts.md`.

## Why

Artifacts, and spell scrolls among them, can decide a game, but no chart shows them. Three
charts show what each player's heroes carry: how much it is worth, how many there are, and the
best of them.

## What the user sees

A new **Artifacts** category, after Kingdom, with three charts:

- **Artifact value:** per player and day, the value of the artifacts the player's heroes wear
  or carry in the backpack, in the ticked classes.
- **Artifact count:** how many such artifacts.
- **Best artifact:** the value of the player's most valuable artifact in the ticked classes.
  The tooltip names it and shows its picture, the same way Best creature does. A scroll is
  named with its spell, such as "Spell scroll (Armageddon)".

Above the charts, one row of checkboxes shared by all three, the same component as the
resource checkboxes: **Treasure, Minor, Major, Relic, Combination, Spell scrolls**. All are
ticked at first except Combination, which is rare. The choice is remembered with the display
options, like the resources. With no box ticked, the charts say "Tick a class to show it".

The value and count tooltips show only the ticked classes: per player the total, then one row
per ticked class, such as "Red: 32,000 (major 12,000, relic 20,000)".

Percentage stacked area works on what is shown. PNG titles name the ticked classes, such as
"Artifact value: major, relic"; export all exports each chart once with the ticked classes.

## Values

- **The five classes:** the artifact's cost in the parser's table (`Artifact::details`).
- **Spell scrolls:** the AI value of the scroll by the level of its spell, with HotA's changes,
  from the wiki's [Artifact](https://heroes.thelazy.net/index.php/Artifact) page:
  level 1: 500, level 2: 2,000, level 3: 3,000, level 4: 8,000, level 5: 10,000; Town Portal,
  Water Walk, Fly and Dimension Door: 20,000. This is not the scroll's sale price (2,500 for
  every scroll); the description of Artifact value says scrolls are valued by spell level.
- **Combination artifacts** count once, at their own cost, not as their parts.
- **Not counted:** war machines, the Cannon, the spell book, the Grail, and unknown artifact IDs.

Descriptions, short:

- Artifact value: "Cost of the heroes' artifacts; scrolls by spell level."
- Artifact count: "Artifacts the heroes wear or carry."
- Best artifact: "Each player's most valuable artifact."

## Parser fixes in this feature

Checked on 2026-12-17 against the Class section of the wiki's Artifact page (156 artifacts):
153 match. To fix:

- **Sleepkeeper** (relic, misc slot, 50,000 gold, from the wiki's page for it) is missing. Its
  ID is 165, found in the `artifacts-sleepkeeper` test saves: Red's Tyris wears it in the first
  misc slot in `[hotseat] 112`.
- **Diplomat's Ring:** major, not minor.
- **Admiral's Hat:** combination, not relic.
- Misspelled names in the code: `SPIRIT_OF_OPRESSION`, `ORB_OF_FIRMAMENT`, `VIAL_OF_LIFEBLOOED`.
- A spell level for each spell, from the wiki, for scroll values.
- `README.md`: drop "Artifact tables do not yet include the Factory and Bulwark additions";
  there are no such artifacts. Drop the "Factory and Bulwark artifacts" item from
  `docs/features/charts-needing-save-data.md`.

Costs were not compared with the wiki. The builder checks them while adding the pictures and
fixes any that differ.

## Pictures

One per artifact, from the wiki's page for each artifact, linked from the Class section of the
[Artifact](https://heroes.thelazy.net/index.php/Artifact) page, such as
`File:Artifact_Cape_of_Velocity.gif`. Spell scrolls: the one scroll picture on the
[Spell scroll](https://heroes.thelazy.net/index.php/Spell_scroll) page,
`Spell_Scroll_artifact.webp`. Kept as downloaded (GIF and WebP), in
`web/public/assets/artifacts/`, named after the artifact's constant like the creature pictures,
with a `SOURCE.md` as for creatures. Shown at the same size as the creature pictures.

## Approaches

1. **Statistics in the Rust data set, one value per class, summed in the frontend (chosen).**
   The data set gets, per player and day, the value and count of each class, and the best
   artifact of each class with its label; the frontend sums the ticked classes and takes the
   best of the ticked ones. Same split as the resources: Rust reads, the frontend combines.
2. **Everything in the frontend from a list of each player's artifacts per day.** More data
   stored per game, and the artifact table would be needed in TypeScript. Not chosen.

## Tests

- Rust, against the `artifacts` saves: values, counts and best artifact per class for a hero
  whose artifacts `info.txt` lists, including a combination artifact counted once and scrolls
  valued by spell level (all 69 spells that can be on a scroll are in these saves; Titan's
  Lightning Bolt only comes from Titan's Thunder).
- Rust: Sleepkeeper read from the new test save; Diplomat's Ring and Admiral's Hat classes.
- Web unit tests: sums and best of the ticked classes; tooltips list only ticked classes; PNG
  titles; cleaning the stored choice.
- Browser test: the Artifacts category, ticking boxes, the best artifact's picture in the tooltip.

## Test saves

`test_data/artifacts-sleepkeeper`: the Sleepkeeper on the map (111), then worn by Red's Tyris
(112).

## Non-goals

- Spells: to be thought about as a whole, with the mage guilds.
- Garrison army strength, highest primary skills, expert skills, spells known: dropped.
- Artifacts in towns or on the map, not carried by heroes.
