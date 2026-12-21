# Army Composition Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A new entry, Army composition, last in the Army category: for one day at a time, a
column per player listing every creature type they have, with picture, name and count.

**Architecture:** Rust produces the finished, sorted list per player and day
(`PlayerSeries.creatures`); the page only draws it. The frontend adds the entry to the Army
category the same way Resources is added to Economy: a pure function puts a `StatInfo` into the
data set the page shows, and `ChartView` draws a view in place of a chart for that ID.

**Tech Stack:** Rust (`h3save`, `h3dataset`, tsify), Svelte 5, TypeScript, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-17-army-composition-design.md`

## Global Constraints

- The entry's ID is `armyComposition`, its name "Army composition", its group "Army". It comes
  after the last Army chart, so Next from Main hero army strength reaches it.
- Sources: every hero the player owns plus every town garrison, as `Player::kingdom_army_strength`.
  A garrison hero is counted once; prison heroes are not counted. Same creature added up; empty
  slots and zero counts left out.
- Order: AI value per creature, highest first; then count, highest first; then creature ID, lowest
  first.
- `creatures` is `null` on days without a save, before a player is in the game, and from the day
  the player is vanquished (`eliminatedDay`); otherwise a list, empty if the player has no
  creatures.
- `name` is `Creature::display_name()`, `icon` is `creatures/<Creature::name()>` as for Best
  creature. An unknown creature does not panic: name `Creature <id>`, icon `null`.
- Texts: "Vanquished", "No creatures", and for a `null` day of a player not vanquished,
  "Not in the game".
- No X-axis or chart type options and no Download PNG on this entry. Download all skips it.
- The day: starts on the last day with a save; Previous day and Next day skip days without a
  save and are disabled at the first and last saved day. Not stored, not shared with any other
  view. Shown as "Day 51" with the day-number X-axis setting, and as the label ("2-3-4") with
  the date setting.
- A game remembered from before this feature has no `creatures`: the entry is left out until
  the saves are loaded again.
- Tests run as in `CLAUDE.md`, all green in every commit. Browser tests on your own port:
  `E2E_PORT=4175 npm run test:e2e`.

## Review Focus

1. A remembered game from before this feature (no `creatures` field) still opens without an
   error, and has no Army composition entry. Test in Task 3.
2. A player hidden in the legend has no column; showing them again brings the column back in
   legend order. Test in Task 3.
3. Eight players with twenty creature types each: the view scrolls sideways or wraps within the
   page and never widens it. Browser test in Task 4 checks the page has no horizontal overflow.
4. The arrow keys still step through the charts on this entry (they reach Army composition and
   leave it). Browser test in Task 4.
5. Names with odd characters given to players appear escaped as text, not HTML. Svelte text
   bindings do this; Task 4 uses no `{@html}`.

## Files

- Modify `crates/h3save/src/player.rs`: `Player::creature_counts`.
- Create `crates/h3save/tests/creature_counts.rs`.
- Modify `crates/h3dataset/src/dataset.rs`: `CreatureCount`, `PlayerSeries.creatures`.
- Modify `crates/h3dataset/tests/dataset.rs`.
- Create `web/src/lib/composition.ts`, `web/tests/unit/composition.test.ts`.
- Create `web/src/components/DayStepper.svelte` (Hero charts will reuse it),
  `web/src/components/ArmyComposition.svelte`.
- Modify `web/src/components/ChartView.svelte`, `web/src/lib/export.ts`,
  `web/tests/unit/export.test.ts`, `web/tests/e2e/saves.spec.ts`.
- Modify `docs/features/README.md`: move the feature to Done.

## Working alongside Artifact charts

Artifact charts is built at the same time in `C:\src\h3tg-artifact-charts` and will likely be
merged first. Expect small conflicts, which the tech lead resolves, in: `ChartView.svelte` (the
line deriving `shown`; keep both wrappers, `withArmyComposition` outermost), `export.ts`
(`exportedStats`), `saves.spec.ts` (the category and chart lists), `docs/features/README.md`.
Do not reshape those files beyond what this plan needs.

---

### Task 1: Creature counts in the parser

**Files:**
- Modify: `crates/h3save/src/player.rs`
- Test: `crates/h3save/tests/creature_counts.rs`

**Interfaces:**
- Produces: `impl Player { #[must_use] pub fn creature_counts(&self) -> Vec<(Creature, u32)> }`,
  sorted as in Global Constraints. Counts added with `saturating_add`.

- [ ] **Step 1: Write the failing tests** in `crates/h3save/tests/creature_counts.rs`, using
  `common::{data_dir, open}` and `h3save::player::players`:
  - `might_and_magic_heroes_add_up_to_fourteen_creatures`: `creatures/[hotseat] 111.GM8`, each
    of the eight players (`test_data/creatures/info.txt`): 14 entries; the creatures are the
    town's 7 non-upgraded and 7 upgraded creatures, each with count equal to its level; the AI
    values never rise down the list. Spell out Red (Castle) in full:
    `[(ARCH_ANGEL, 7), (ANGEL, 7), (CHAMPION, 6), (CAVALIER, 6), …, (HALBERDIER, 1), (PIKEMAN, 1)]`,
    in the order the AI values give.
  - `town_garrisons_are_counted`: `kingdom_army_strength/[hotseat] 114.GM2`, Green:
    `[(ANGEL, 1), (HALBERDIER, 14)]` (14 Halberdiers in the town, Rion with 1 Angel visiting).
  - `a_garrison_hero_is_counted_once`: `kingdom_army_strength/[hotseat] 115.GM2`, Green, Orange
    and Purple each `[(ANGEL, 1), (HALBERDIER, 14)]`.
  - `new_creatures_are_known`: every save in `bulwark` and `factory`, every player: every
    creature in `creature_counts` has `is_known()`.
  - `no_creature_twice`: every save in `long_game`, every player: no creature appears twice,
    and no count is 0.

- [ ] **Step 2: Run them and see them fail**

Run: `cargo test -p h3save --test creature_counts`
Expected: FAIL to compile, "no method named `creature_counts`".

- [ ] **Step 3: Implement `Player::creature_counts`** next to `kingdom_army_strength`. Sum
  `creatures`/`creature_count` of `self.heroes()` and `self.towns()` into a `BTreeMap<Creature, u32>`,
  skipping `Creature::EMPTY` and 0, then sort by `(Reverse(ai_value.unwrap_or(0)), Reverse(count), id)`.

- [ ] **Step 4: Run them and see them pass**, then the whole Rust suite and clippy.

Run: `cargo test && cargo clippy --all-targets -- -D warnings && cargo fmt --all --check`
Expected: all pass, no warnings.

- [ ] **Step 5: Commit**

```bash
git commit -m "Count each player's creatures over heroes and garrisons" -- crates/h3save
```

### Task 2: Creature lists in the data set

**Files:**
- Modify: `crates/h3dataset/src/dataset.rs`
- Test: `crates/h3dataset/tests/dataset.rs`

**Interfaces:**
- Consumes: `Player::creature_counts` (Task 1).
- Produces, in Rust and in the generated TypeScript:
  ```rust
  /// One creature type a player has on a day.
  pub struct CreatureCount { pub name: String, pub icon: Option<String>, pub count: u32 }
  ```
  with the same derives and tsify attributes as `PlayerSeries`, exported from `lib.rs`, and
  `PlayerSeries.creatures: Vec<Option<Vec<CreatureCount>>>` (TypeScript:
  `creatures: (CreatureCount[] | null)[]`), one entry per day.

- [ ] **Step 1: Write the failing tests** in `crates/h3dataset/tests/dataset.rs`:
  - `creatures_are_listed_with_names_and_pictures`: the two `creatures` saves; Red on day 1
    starts with `{ name: "Archangel", icon: Some("creatures/ArchAngel"), count: 7 }` and has 14
    entries.
  - `creatures_follow_the_days`: `long_game`: `creatures.len() == days.len()`; `None` on every
    day whose `file` is `None`; for every player with an `eliminated_day`, `None` on that day and
    after, and `Some` on the saved day before it.
  - `a_player_without_creatures_has_an_empty_list`: find a saved day in the test data where a
    living player has no creatures (if none exists, build one by passing a `SaveFile` with the
    player's heroes' and towns' creatures cleared to `Builder::add_save`), and assert `Some(vec![])`.

- [ ] **Step 2: Run and see them fail.** Run: `cargo test -p h3dataset`. Expected: compile error,
  no field `creatures`.

- [ ] **Step 3: Implement.** `PlayerDay` gets `creatures: Vec<CreatureCount>`, filled in
  `Summary::new` from `player.creature_counts()`; `player_series` spreads it with `spread`, `None`
  for days without a save, before the first save the player is in, and from the eliminated save.

- [ ] **Step 4: Run all Rust checks, the WebAssembly tests, and the web type check.**

Run: `cargo test && cargo clippy --all-targets -- -D warnings && cargo fmt --all --check`, then
`CARGO_TARGET_WASM32_UNKNOWN_UNKNOWN_RUNNER=wasm-bindgen-test-runner cargo test -p h3wasm --target wasm32-unknown-unknown`,
then in `web`: `npm test` (the type test checks `creatures`, `name`, `icon`, `count` are declared).
Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git commit -m "Give each player's creatures per day in the data set" -- crates/h3dataset
```

### Task 3: The entry and its columns, as data

**Files:**
- Create: `web/src/lib/composition.ts`, `web/tests/unit/composition.test.ts`
- Modify: `web/src/lib/export.ts`, `web/tests/unit/export.test.ts`

**Interfaces:**
- Consumes: `PlayerSeries.creatures`, `CreatureCount` (Task 2); `displayName` (`names.ts`);
  `axisLabel` (`format.ts`).
- Produces (in `composition.ts`):
  - `export const ARMY_COMPOSITION_ID = "armyComposition";`
  - `export function withArmyComposition(dataset: Dataset): Dataset`: adds
    `{ ...lastArmyStat, id: ARMY_COMPOSITION_ID, name: "Army composition", description: null }`
    right after the last statistic whose group is "Army". Returns the data set unchanged when
    any player lacks a `creatures` array, or when there is no Army statistic. Does not change
    its input.
  - `export function savedDays(dataset: Dataset): number[]`: indices of days with a `file`.
  - `export function stepDay(dataset: Dataset, index: number, by: -1 | 1): number | undefined`:
    the next saved day index in that direction, `undefined` at the end.
  - `export function dayText(day: Day, xAxis: XAxisMode): string`: "Day 51" or "2-3-4".
  - `export interface Column { id: string; name: string; color: string; creatures: CreatureCount[]; note: string | null }`
  - `export function columns(dataset: Dataset, dayIndex: number, hidden: ReadonlySet<string>, names: PlayerNames): Column[]`:
    one per visible player in `dataset.players` order (the legend's). `note` is "Vanquished"
    when `creatures` is `null` and `eliminatedDay` is at or before the day, "Not in the game"
    for any other `null`, "No creatures" for an empty list, else `null`.
  - In `export.ts`: `exportedStats` also leaves out `ARMY_COMPOSITION_ID`.

- [ ] **Step 1: Write the failing tests** in `composition.test.ts`, on the `long_game` data
  set (add it to `tests/unit/saves.ts` like the others if it is not there) and small made-up
  data sets:
  - "comes last in Army": `categories(withArmyComposition(d).playerStats)` Army names end with
    "Main hero army strength", "Army composition".
  - "is left out for a game remembered without creature lists": delete `creatures` from every
    player; `withArmyComposition` returns the same object.
  - "follows the legend order and leaves out hidden players": with `hidden = new Set(["blue"])`,
    the column IDs are the players' IDs in data set order without "blue".
  - "says Vanquished from the day a player is out": Tan in `long_game` on its `eliminatedDay`
    and on the last day: note "Vanquished", `creatures` `[]`.
  - "says No creatures for an empty list" and "Not in the game" for a `null` before
    elimination (made-up data).
  - "uses the given player names": `columns(..., { red: "Ann" })[0].name === "Ann"`.
  - "steps over days without a save": made-up days with files on 0, 1, 3: `stepDay(d, 1, 1) === 3`,
    `stepDay(d, 3, -1) === 1`, `stepDay(d, 3, 1) === undefined`, `stepDay(d, 0, -1) === undefined`.
  - "shows the day as the X-axis does": `dayText(day51, "day") === "Day 51"`,
    `dayText(day51, "date") === day51.label`.
  - In `export.test.ts`: "export all skips Army composition".

- [ ] **Step 2: Run and see them fail.** Run (in `web`): `npx vitest run tests/unit/composition.test.ts tests/unit/export.test.ts`.
  Expected: FAIL, module or exports missing.

- [ ] **Step 3: Implement** `composition.ts` and the `exportedStats` change.

- [ ] **Step 4: Run and see them pass**, then `npm test` and `npm run check`. Expected: all pass,
  0 errors, 0 warnings.

- [ ] **Step 5: Commit**

```bash
git commit -m "Add Army composition to the Army category, with a column per shown player" -- web/src/lib web/tests/unit
```

### Task 4: The view

**Files:**
- Create: `web/src/components/DayStepper.svelte`, `web/src/components/ArmyComposition.svelte`
- Modify: `web/src/components/ChartView.svelte`, `web/tests/e2e/saves.spec.ts`, `docs/features/README.md`

**Interfaces:**
- Consumes: everything in Task 3.
- Produces:
  - `DayStepper.svelte`, props `{ dataset: Dataset; index: number; onchange: (index: number) => void }`:
    a "‹ Previous day" button (`data-testid="previous-day"`), the day text
    (`data-testid="day-shown"`, from `dayText` and `game.options.xAxis`), a "Next day ›" button
    (`data-testid="next-day"`), each disabled when `stepDay` gives `undefined`.
  - `ArmyComposition.svelte`, props `{ dataset: Dataset }`: holds the day index (starting on the
    last of `savedDays`, reset when `dataset` changes), the `DayStepper`, and one column per
    `columns(...)` entry (`data-testid="composition-<playerId>"`): the name in the player's
    colour, then per creature a row of a 32 × 32 picture (`assets/<icon>.png`, empty `alt`),
    the name and the count (`formatValue(count, "count")`), or the note.
  - In `ChartView.svelte`: `shown` is `withArmyComposition(withResourcesChart(...))`. For
    `ARMY_COMPOSITION_ID` the `.plot` area shows `ArmyComposition` instead of the chart, the
    description paragraph is not shown, `DisplayOptions` and Download PNG are not shown; Download
    all stays. Previous and Next (charts) and the arrow keys work as for any chart.

- [ ] **Step 1: Write the failing browser test** in `saves.spec.ts`, "Army composition shows each
  player's creatures for a day", with the two `creatures` saves:
  - From Main hero army strength, Next chart opens "Army composition" (heading level 2).
  - Eight columns; Red's first row has the Archangel picture (`naturalWidth` 32 once loaded),
    "Archangel" and "7"; Red has 14 rows.
  - `day-shown` reads "Day 2"; Previous day changes it to "Day 1" and is then disabled; Next
    day is disabled again after stepping back to "Day 2".
  - No `download-chart` button and no chart type options on this entry; `download-all` is there.
  - Hiding Red in the legend chips leaves seven columns.
  - The page does not scroll sideways at a 1024 px wide window:
    `document.documentElement.scrollWidth <= window.innerWidth`.
  - Update the existing tests that list the Army charts so they include "Army composition".

- [ ] **Step 2: Run it and see it fail.** Run (in `web`): `E2E_PORT=4175 npx playwright test -g "Army composition"`.
  Expected: FAIL, no "Army composition".

- [ ] **Step 3: Implement** the two components and the `ChartView` changes. Look: columns side by
  side with a gap, each at least 180 px wide, wrapping onto more rows when they do not fit;
  count right-aligned; both themes via the existing CSS variables (`--text`, `--text-muted`,
  `--border`, `--surface`). No `{@html}`.

- [ ] **Step 4: Run the whole suite** as in `CLAUDE.md`, browser tests with `E2E_PORT=4175`.
  Expected: all pass, 0 warnings.

- [ ] **Step 5: Move the feature to Done** in `docs/features/README.md`: remove "Army
  composition" from Planned (renumber), add to Done: "Army composition (Army): every player's
  creatures for a day, side by side."

- [ ] **Step 6: Commit**

```bash
git commit -m "Show Army composition: each player's creatures for a day, side by side" -- web docs/features/README.md
```

- [ ] **Step 7: Stop for the visual review.** Do not start anything else. Report that the branch
  is ready; the tech lead serves it from this worktree for the user to look at, and sends back
  any changes the user asks for.

---

## Revision after the user's review (2026-12-21)

The spec's "What the user sees" was revised (see its last section): Show and Order by
dropdowns, a Kingdom army strength strip to choose the day, and the strength in each column
heading. Tasks 5 to 7 build it on top of Tasks 1 to 4. Same rules, same port
(`E2E_PORT=4175`), every commit green.

### Revision constraints

- Labels, exactly: "Show" with "Top 3", "Top 7", "Top 10", "Top 15", "Top 20", "All"; "Order by"
  with "Best creature", "Highest value". Defaults: Top 7, Best creature.
- "Highest value": count × `value`, highest first; a stable sort of the Best creature
  list, so ties keep that order. "and N more" (N = types left out) only when the list is cut.
- Both choices live in `ChartOptions` (remembered and cleaned like the others). Changing either
  must not reset the day shown.
- The strip shows the values of the statistic `armyStrength` (Kingdom army strength) for the
  players not hidden by the chips, with gaps on days without a value, and a vertical line on
  the day shown. Clicking or dragging picks the nearest saved day. With the strip focused,
  ArrowLeft and ArrowRight step through saved days and do not move to another chart; with
  anything else focused they still step through the charts.
- Column heading: dot in the player's colour, name in `--text`, then the strength on that day
  (`formatValue(v, "count")`), nothing when the player has no value that day.

### Revision Review Focus

1. Changing Show or Order by leaves the day where it was. Browser test in Task 7.
2. Arrow keys: with the strip focused they change the day, not the chart; with nothing focused
   they still change the chart. Browser test in Task 7.
3. A stored `compositionTop` or `compositionOrder` that is not valid falls back to the default.
   Unit test in Task 6.
4. Top N larger than a player's list: no "and N more" line, no error. Unit test in Task 6.
5. Hiding a player with the chips removes their line from the strip as well as their column.
   Browser test in Task 7.

### Task 5: Each creature's value in the data set

**Files:** Modify `crates/h3dataset/src/dataset.rs`, `crates/h3dataset/tests/dataset.rs`,
`web/tests/unit/types.test.ts`.

**Interfaces:** Produces `CreatureCount.value: u32`, the creature's AI value per creature (as
used for the order; 0 for an unknown creature).

- [ ] **Step 1: Failing tests.** In `dataset.rs` tests: every entry's `value` equals its
  creature's AI value (e.g. Red's Archangel in the `creatures` saves has the Archangel's AI
  value), and the Best creature order is non-increasing in `value`. In `types.test.ts`: `value`
  is a number. Also extend the JSON shape test.
- [ ] **Step 2: Run and see them fail.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run the full set; all green.**
- [ ] **Step 5: Commit** — "Give each creature in the lists its value per creature".

### Task 6: Show, Order by and the strip, as data

**Files:** Modify `web/src/lib/options.ts`, `web/src/lib/composition.ts`, their unit tests.

**Interfaces (produces):**
- In `options.ts`: `export type CompositionTop = 3 | 7 | 10 | 15 | 20 | "all"`,
  `export const COMPOSITION_TOPS: readonly { value: CompositionTop; label: string }[]`,
  `export type CompositionOrder = "best" | "total"`,
  `export const COMPOSITION_ORDERS: readonly { value: CompositionOrder; label: string }[]`;
  `ChartOptions` gains `compositionTop` (default 7) and `compositionOrder` (default "best");
  `cleanOptions` cleans both.
- In `composition.ts`: `Column` gains `strength: number | null` and `more: number` (types left
  out); `columns(dataset, dayIndex, hidden, names, top: CompositionTop, order: CompositionOrder)`.
  `export function nearestSavedDay(dataset: Dataset, index: number): number` (the saved day
  nearest to a day index; ties go to the earlier day).

- [ ] **Step 1: Failing tests:** defaults and cleaning of the two options (a stored `5` or
  `"worst"` falls back); `columns` with top 3 gives 3 creatures and `more` = rest; "all" and a
  list shorter than N give `more` 0; order "total" on made-up creatures (e.g. 1 × 5000 vs
  300 × 100 → the 300 first; equal totals keep the Best creature order); `strength` is the
  `armyStrength` value on that day, `null` when there is none; `nearestSavedDay` with saves on
  0, 1, 3: 2 → 1, 3 → 3.
- [ ] **Step 2: Run and see them fail.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: `npm test`, `npm run check`; all green.**
- [ ] **Step 5: Commit** — "Cut and order the Army composition columns, and give each its Kingdom army strength".

### Task 7: The view

**Files:** Create `web/src/components/StrengthStrip.svelte`. Modify
`web/src/components/ArmyComposition.svelte`, `web/src/components/ChartView.svelte` (only if the
arrow keys need it), `web/tests/e2e/saves.spec.ts`.

**Interfaces:** `StrengthStrip.svelte`, props `{ dataset: Dataset; index: number; onchange: (index: number) => void }`,
`data-testid="strength-strip"`, focusable (`tabindex="0"`), an ECharts line chart about 150 px
tall in the page's chart colours and theme, no legend, no tooltip needed. Dropdowns:
`data-testid="composition-top"` and `data-testid="composition-order"`, labelled "Show" and
"Order by". The "and N more" line: `data-testid="composition-more-<playerId>"`. The heading's
strength: `data-testid="composition-strength-<playerId>"`.

- [ ] **Step 1: Failing browser test(s)**, extending "Army composition shows each player's
  creatures for a day" or beside it, with the `creatures` saves and `long_game` where days
  matter:
  - Default Top 7: Red shows 7 rows and "and 7 more"; choosing All shows 14 and no more-line;
    choosing Top 3 then reloading keeps Top 3.
  - Order by "Highest value" changes Red's first row to the creature with the largest
    count × value.
  - Each heading shows the strength, equal to the Kingdom army strength chart's value that day.
  - Clicking near the left edge of the strip shows the first saved day; dragging from left to
    right moves the day forward; ArrowLeft with the strip focused steps back one saved day and
    the heading still reads "Army composition".
  - Changing Show or Order by leaves the day shown unchanged.
  - Hiding Red with the chips removes Red's column and Red's line in the strip.
  - The page still does not scroll sideways at 1024 px.
- [ ] **Step 2: Run and see it fail.**
- [ ] **Step 3: Implement.** Dropdowns at the top right of the view, wrapping under the heading
  on narrow screens; the strip full width; DayStepper under it.
- [ ] **Step 4: Run the whole suite; all green.**
- [ ] **Step 5: Commit** — "Choose the Army composition day on a Kingdom army strength strip, with Show and Order by".
- [ ] **Step 6: Stop for the visual review** again, as in Task 4 Step 7.

### Task 8: Narrow columns (after the second review)

The user asked for rows of only the picture and the count, with the creature's name on hover,
so all players fit across the screen. Spec: "Each row" and "Narrow columns" in "What the user
sees".

**Files:** Modify `web/src/components/ArmyComposition.svelte`, `web/tests/e2e/saves.spec.ts`.

**Constraints:**
- A row: the 32 × 32 picture with `alt` and `title` both the creature's name, then the count
  right-aligned. No name text in the row. A creature without a picture shows its name in a box
  the picture's height instead.
- Columns: `minmax(min(100px, 100%), 1fr)`; eight players fit in one row at 1024 px wide when the
  window has no side panel in the way (check how wide the area is; if eight cannot fit at
  1024 px, say what the width allows rather than squeezing the pictures).
- Heading on two lines: dot and name (ellipsis when too long, full name in `title`), then the
  strength (or the note, e.g. "Vanquished").
- No other change to the look.

- [ ] **Step 1: Failing browser test:** with the `creatures` saves and All, Red's first row's
  picture has `alt` and `title` "Archangel" and the row has no visible text "Archangel"; the
  count "7" is in the row; at 1400 px all eight columns' tops are equal (one row of columns);
  at 1024 px the page still has no sideways scroll. Update existing assertions that read the
  creature name from the row text.
- [ ] **Step 2: Run and see it fail.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run the whole suite; all green.**
- [ ] **Step 5: Commit** — "Show Army composition rows as picture and count, with the name on hover, so all players fit across".
- [ ] **Step 6: Stop for the visual review.**

### Task 9: Narrower columns, and old remembered lists (after the third review)

1. **Narrower columns.** The user chose narrower columns over moving the side panel. Columns:
   `minmax(min(84px, 100%), 1fr)`, gap 12 px. A five-digit count ("12,345") with the picture
   must still fit in a column without overflow or wrapping; if 84 px is too narrow for that,
   use the smallest width that fits and say what it is. Report columns per row at 1024, 1280,
   1400 and 1600 px, as before.
2. **Old remembered lists.** A game remembered while the branch was being built has creature
   lists without `value`; "Highest value" then compares `NaN` and leaves the order unchanged.
   Treat lists without a numeric `value` on every creature like lists that are missing:
   `withArmyComposition` leaves the entry out until the saves are loaded again (as for a game
   remembered before the feature).

- [ ] **Step 1: Failing tests:** unit, "is left out for a game remembered without creature
  values" (delete `value` from every creature: `withArmyComposition` returns the same object);
  browser, a column at the narrower width shows "12,345"-wide counts without overflow (or
  check `scrollWidth <= clientWidth` on every row with the `creatures` saves and `long_game`).
- [ ] **Step 2: Run and see them fail.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run the whole suite; all green.**
- [ ] **Step 5: Commit** (one or two commits).
- [ ] **Step 6: Stop for the visual review.**

### Task 10: Final touches (after the fourth review)

The user's last remarks:

1. **Instant creature names.** The native `title` tooltip waits about a second. Replace it with
   a tooltip of our own that shows at once when the pointer is on a picture (and on keyboard
   focus is not needed: pictures are not focusable). Above the picture, in the look of the
   chart tooltips (the page's tooltip colours in both themes), kept inside the window near the
   edges. Keep `alt` as the name; drop `title` so two tooltips never show. The no-picture box
   keeps showing its name as text. No `{@html}`.
2. **Count next to its picture.** Today the count is right-aligned to the column's far edge, so
   it reads as belonging to the next player. Put it straight after the picture, left-aligned,
   with a small gap (about 6 px). Columns stay 84 px minimum.
3. **Vanquished lines on the strip.** One dashed vertical line per player out of the game, on
   the day they are out, in the player's colour: the same line style as `eliminationSeries` in
   `chart.ts` (reuse it or its style, don't copy numbers by hand), but with no label. Players
   hidden with the chips get no line, as in the main charts.

- [ ] **Step 1: Failing tests:** unit (`strip.ts`): with `long_game`, a vanquished-line series
  with one line per eliminated, shown player at its `eliminatedDay`, in the player's colour,
  dashed, no label; hidden players left out. Browser: hovering Red's first picture shows a
  tooltip "Archangel" within 100 ms (check it is visible right after `hover()`, without
  waiting), and no element has `title` set to the name; the count's left edge is within 10 px
  of the picture's right edge.
- [ ] **Step 2: Run and see them fail.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run the whole suite; all green.**
- [ ] **Step 5: Commit.**
- [ ] **Step 6: Stop for the visual review.**
