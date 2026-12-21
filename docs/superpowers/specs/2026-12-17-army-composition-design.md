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
Army composition                    Show: [Top 7 ▾]   Order by: [Best creature ▾]
┌ Kingdom army strength ───────────────────────────│─────────┐
│            ____/‾‾‾‾\___                         │  ___/‾  │
│ ____/‾‾‾‾‾/             \_______/‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾│‾‾       │
└──────────────────────────────────────────────────│─────────┘
‹ Previous day                 Day 51                  Next day ›

● Red       ● Blue      ● Orange    ● Green     ● Tan       ● Teal      ● Purple    ● Pink
412,300     298,750     150,200     Vanquished  88,400      61,000      45,900      12,300
[img]    7  [img]    4  [img]    3              [img]   10  …
[img]   13  [img]   21  [img]   12
…           …           …
and 9 more  and 4 more
```

- **One column per player**, in the same order as the chart legend. Players hidden with the
  player chips at the top of the page are left out. The heading is a dot in the player's colour,
  the name in the normal text colour (readable in both themes), and the player's Kingdom army
  strength on that day, as the Kingdom army strength chart gives it.
- **Each row** is one creature type the player has that day: its picture and count, the counts
  of all the player's heroes and town garrisons added up. The creature's name shows at once when
  the pointer is on the picture, and the count sits right after the picture, and is the picture's text for screen readers. A creature with no
  picture shows its name in place of the picture.
- **Narrow columns:** about 100 px each, so eight players fit side by side on a laptop screen;
  the heading is two lines, the dot and name, then the Kingdom army strength.
- **Order by**, a dropdown:
  - **"Best creature"** (the default): by the creature's AI value per creature, highest first;
    then by count, highest first.
  - **"Highest value"**: by count × AI value per creature, highest first; ties keep the
    Best creature order.
- **Show**, a dropdown: "Top 3", "Top 7" (the default), "Top 10", "Top 15", "Top 20" and "All".
  A player with more creature types than shown gets a last line "and N more".
- Both dropdowns are remembered between visits, like the chart options, and changing them does
  not change the day shown.
- **Vanquished:** from the day a player is out of the game, the column shows "Vanquished".
- A player in the game with no creatures shows an empty column with "No creatures".
- **The Kingdom army strength strip**, about 150 px tall, above the columns: a line per shown
  player, the same values as the Kingdom army strength chart, a dashed line in the player's
  colour on the day each player is vanquished (as in the charts, without the label), and a
  vertical line on the day shown. Clicking or dragging along it chooses the day, and the columns follow while dragging.
  With the strip focused, the left and right arrow keys step to the previous and next saved day
  (and do not change the chart). Days without a save are gaps in the lines and are never chosen.
- **The day stepper** under the strip: Previous day and Next day, starting on the last day; days
  without a save are skipped.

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
  player has no creatures) of `{ name, icon, count, value }`, sorted as above. `name` and `icon` are as
  for Best creature: the parser's creature name, and the picture path such as
  `creatures/BlackDragon` (`assets/creatures/BlackDragon.png`, already in the site). Each entry
  also has `value`, the creature's AI value per creature, so the page can order by total value
  without its own copy of the values.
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
- Army values per creature in the view: the order shows them, and the charts show the totals.
- Losses between days: that is Battles (`2026-12-17-battles-design.md`), which builds on this data.

## Revised after the first review (2026-12-21)

The user looked at the first build and asked for: a Show dropdown (top 3, 7, 10, 15, 20 or all,
default 7), an Order by dropdown ("Best creature", the default, or "Highest value"), a way
to drag through the days, and Kingdom army strength alongside. The player chips at the top of the
page already choose the players, so this view has no player checkboxes of its own. The sections
above describe the revised view.

After the second build the user asked for narrower columns: rows show only the picture and the
count, with the creature's name on hover, so all players fit across the screen. Hover only; a
tap to show the name on touch screens is left for the phone layout.
