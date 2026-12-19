# Strongest and Main Hero Army Strength Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Two new charts in the Army category, Strongest hero army strength and Main hero army
strength, each naming the hero in the tooltip, with a one-line chart description and change
marks on Main hero army strength.

**Architecture:** The selection rules live in `h3save` on `Player`. `h3dataset` adds two
labelled player statistics and an optional `description` to `StatInfo`. The frontend shows the
description under the chart title and in the PNG subtitle, and marks the days the main hero
changes, worked out from the labels.

**Tech Stack:** Rust 2024 (`h3save`, `h3dataset`), Svelte 5, TypeScript, ECharts, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-16-hero-army-charts-design.md`

## Global Constraints

- Statistic IDs `strongestHeroArmyValue` and `mainHeroArmyValue`, group "Army", unit count,
  right after `bestCreature`, in that order.
- Names shown: "Strongest hero army strength" and "Main hero army strength".
- Descriptions, exactly: Main hero army strength: "Army strength of each player's most experienced
  hero." Strongest hero army strength: "Each player's highest hero army strength." No other
  statistic gets a description; theirs is `null`.
- Labels are the hero's name (`Hero::name()`), with no icon.
- Which heroes count: `Player::heroes()` (on the map and in town garrisons; prisons have no owner
  and are never in it).
- Hero army strength is `Hero::army_strength()`, unchanged.
- Main hero: most experience; ties by higher hero army strength, then first in `Player::heroes()`.
  Strongest hero: highest hero army strength; ties by first in `Player::heroes()`.
- A player with no heroes: value 0, no label. Days without a save and players out of the game stay
  empty (the data set already does this).
- Library code must not panic: the `deny` lints in each crate's `lib.rs` apply.
- Tests run as in `CLAUDE.md`, all green in every commit.

## Review Focus

1. A day where two heroes tie on experience: the higher hero army strength must win, then the
   first listed. Test in Task 1.
2. A hero in a town garrison is the main or strongest hero, valued unscaled. Test in Task 2
   (`[hotseat] 115.GM3`).
3. A game remembered in the browser before this feature: its `playerStats` entries have no
   `description` field. The page must treat a missing description like `null`. Test in Task 3.
4. A gap of days without a save between two different main heroes: marked on the first day after
   the gap. A day with no heroes (no label) between two different heroes: marked too. Test in
   Task 4.
5. Two heroes with the same name hide a change. Accepted by the spec. No test, but don't "fix" it.

## Files

- Modify `crates/h3save/src/player.rs`: `main_hero`, `strongest_hero`, unit tests.
- Modify `crates/h3dataset/src/stats.rs`: `StatInfo::description`, two statistics.
- Modify `crates/h3dataset/tests/dataset.rs`: new tests, updated label and JSON shape checks.
- Modify `crates/h3wasm/tests/web.rs` only if it breaks (it checks `bestCreature` labels only).
- Modify `web/src/lib/export.ts`: `chartTitle`.
- Modify `web/src/components/ChartView.svelte`: the description line.
- Modify `web/src/lib/chart.ts`: `labelChanges`, the marks.
- Modify `web/tests/unit/export.test.ts`, `web/tests/unit/chart.test.ts`,
  `web/tests/unit/sections.test.ts`, `web/tests/e2e/saves.spec.ts`.
- Modify `docs/features/README.md`: move the feature to Done.

---

### Task 1: The selection rules in `h3save`

**Files:**
- Modify: `crates/h3save/src/player.rs`
- Test: a `#[cfg(test)] mod tests` at the end of `crates/h3save/src/player.rs`

**Interfaces:**
- Produces:
  - `pub fn main_hero(heroes: &[Hero]) -> Option<&Hero>`
  - `pub fn strongest_hero(heroes: &[Hero]) -> Option<&Hero>`
  - `impl Player { pub fn main_hero(&self) -> Option<&Hero>; pub fn strongest_hero(&self) -> Option<&Hero> }`,
    which call the free functions with `self.heroes()`.

The free functions take a slice so the unit tests can build heroes with `Hero { experience,
creatures, creature_count, player: 0, on_map: 1, ..Hero::default() }` without a save. Hero
charts (a later feature) reuses `Player::main_hero` for its stars, so keep the rule in this one
place.

- [ ] **Step 1: Write the failing tests**

Build heroes with a helper `hero(experience: u32, angels: u32) -> Hero` (`Creature::ANGEL`
in slot 0, that many). Tests:

```rust
#[test]
fn most_experience_wins_over_a_larger_army() {
    let heroes = [hero(1000, 10), hero(2000, 1)];
    assert_eq!(main_hero(&heroes), Some(&heroes[1]));
    assert_eq!(strongest_hero(&heroes), Some(&heroes[0]));
}

#[test]
fn an_experience_tie_goes_to_the_larger_army_then_the_first_listed() {
    let heroes = [hero(1000, 1), hero(1000, 5), hero(1000, 5)];
    assert_eq!(main_hero(&heroes), Some(&heroes[1]));
}

#[test]
fn an_army_tie_goes_to_the_first_listed() {
    let heroes = [hero(10, 3), hero(20, 3)];
    assert!(std::ptr::eq(strongest_hero(&heroes).unwrap(), &heroes[0]));
}

#[test]
fn a_garrison_hero_counts_unscaled() {
    // on_map 0 and owned: in a garrison. Attack 10 would scale it on the map.
    let garrison = Hero { on_map: 0, attack: 10, ..hero(5, 2) };
    let on_map = Hero { attack: 0, ..hero(1, 2) };
    assert_eq!(strongest_hero(&[on_map.clone(), garrison.clone()]), Some(&on_map));
    assert_eq!(main_hero(&[on_map, garrison.clone()]), Some(&garrison));
}

#[test]
fn no_heroes_gives_none() {
    assert_eq!(main_hero(&[]), None);
    assert_eq!(strongest_hero(&[]), None);
}
```

Use `std::ptr::eq` wherever two heroes in a tie test are equal by value, so the test proves
*which* one was chosen.

- [ ] **Step 2: Run them and see them fail**

Run: `cargo test -p h3save --lib player::tests`
Expected: compile errors, `main_hero` and `strongest_hero` not found.

- [ ] **Step 3: Implement** `main_hero` and `strongest_hero` in `crates/h3save/src/player.rs`, and
  the two `Player` methods, each with a doc comment stating the tie rule. One pass with
  `Iterator::fold` or a loop that replaces the best only on a strictly better key keeps "first
  listed wins" without sorting. No indexing (the crate denies it).

- [ ] **Step 4: Run the tests and see them pass**

Run: `cargo test -p h3save --lib player::tests` → PASS. Then `cargo clippy --all-targets -- -D warnings` → no output.

- [ ] **Step 5: Commit**

```bash
git commit -m "Pick each player's main hero and strongest hero" -- crates/h3save/src/player.rs
```

### Task 2: Two statistics and descriptions in the data set

**Files:**
- Modify: `crates/h3dataset/src/stats.rs`
- Test: `crates/h3dataset/tests/dataset.rs`

**Interfaces:**
- Consumes: `Player::main_hero`, `Player::strongest_hero` (Task 1).
- Produces:
  - `StatInfo.description: Option<&'static str>`, serialized as `description` (`null` when
    `None`), present on every player and hero statistic.
  - Player statistics `strongestHeroArmyValue` and `mainHeroArmyValue` with `labels` (hero
    names) and `icons` rows of all `null`.
  - TypeScript: `StatInfo.description: string | null` in the generated `h3wasm.d.ts`.

The existing `info()` and `percent()` constructors set `description: None`. Add a `const fn
described(id, name, group, description)` for the two new ones. The label function is
`fn hero_name(hero: Option<&Hero>) -> Option<Label>` wrapped for each statistic: `Label { text:
hero.name(), icon: None }`.

- [ ] **Step 1: Write the failing tests**

In `crates/h3dataset/tests/dataset.rs`:

```rust
#[test]
fn strongest_hero_army_strength_names_the_hero() {
    let files = ["[hotseat] 111.GM3", "[hotseat] 112.GM3", "[hotseat] 113.GM3", "[hotseat] 114.GM3", "[hotseat] 115.GM3"];
    let dataset = dataset_from("kingdom_army_strength", &files).unwrap();
    check_shape(&dataset);
    // From info.txt. Day 5: Rion in the garrison with 1 angel and 14 halberdiers, unscaled.
    assert_eq!(values(&dataset, "green", "strongestHeroArmyValue"), some(&[5019, 5142, 5142, 5142, 6629]));
    assert_eq!(labels(&dataset, "green", "strongestHeroArmyValue"), named(&[Some("Rion"); 5]));
    // One hero each, so the main hero is the same hero.
    assert_eq!(values(&dataset, "green", "mainHeroArmyValue"), values(&dataset, "green", "strongestHeroArmyValue"));
    assert_eq!(values(&dataset, "purple", "mainHeroArmyValue"), some(&[5019, 5019, 5269, 5269, 6629]));
}

#[test]
fn the_hero_army_charts_follow_best_creature_with_descriptions() {
    let dataset = dataset_from("kingdom_army_strength", &["[hotseat] 111.GM3"]).unwrap();
    let ids: Vec<&str> = dataset.player_stats.iter().map(|s| s.id).collect();
    let at = ids.iter().position(|&id| id == "bestCreature").unwrap();
    assert_eq!(ids[at + 1..at + 3], ["strongestHeroArmyValue", "mainHeroArmyValue"]);
    let stat = |id| dataset.player_stats.iter().find(|s| s.id == id).unwrap();
    assert_eq!((stat("strongestHeroArmyValue").name, stat("strongestHeroArmyValue").group), ("Strongest hero army strength", "Army"));
    assert_eq!(stat("mainHeroArmyValue").name, "Main hero army strength");
    assert_eq!(stat("strongestHeroArmyValue").description, Some("Each player's highest hero army strength."));
    assert_eq!(stat("mainHeroArmyValue").description, Some("Army strength of each player's most experienced hero."));
    assert!(dataset.player_stats.iter().filter(|s| s.group != "Army" || !s.id.contains("HeroArmy")).all(|s| s.description.is_none()));
    assert!(dataset.hero_stats.iter().all(|s| s.description.is_none()));
}
```

The Purple values come from `info.txt` (Ingham, one hero). Confirm days 1–4 against it, and day
5 is 6629.

Then a `long_game` test of a handover. Find the day first:
- Write a throwaway test that prints, for Green on days 44–47 of `long_game`, each hero's name,
  experience and `army_strength()`. Green's kingdom army strength drops from day 45 to day 46.
  Look for a day where the creatures move from the most experienced hero to another one. If
  Green's drop is not a handover, look at the other players.
- Delete the throwaway test.
- Write `main_hero_stays_while_strongest_follows_the_creatures` with the names and values you
  found: on the handover day, `strongestHeroArmyValue` labels the receiving hero and
  `mainHeroArmyValue` labels the experienced hero, with the experienced hero's (lower) value.
  Also pin the main hero of each player on days 1, 30 and 63.

Update the existing checks the new labels break:
- `check_labels`: the labelled statistics are `["bestCreature", "mainHeroArmyValue",
  "strongestHeroArmyValue"]` (`BTreeMap` order). Keep "a picture with every label" for
  `bestCreature` only; the two hero rows have no icons at all.
- `json_has_the_shape_the_frontend_expects`: `playerStats[0]` keys gain `"description"`, and
  `playerStats[0]["description"]` is `null`. Compare `blue["labels"]["bestCreature"]` and
  `blue["icons"]["bestCreature"]` instead of the whole maps.

- [ ] **Step 2: Run them and see them fail**

Run: `cargo test -p h3dataset`
Expected: compile error, no `description` on `StatInfo`. After adding only the field, the new
tests fail on missing statistics.

- [ ] **Step 3: Implement** `description` and the two statistics in `crates/h3dataset/src/stats.rs`.
  The values are `big(hero.army_strength())`, or 0 when there is no hero.

- [ ] **Step 4: Run everything and see it pass**

Run: `cargo test` and `cargo clippy --all-targets -- -D warnings`, then the `h3wasm` WebAssembly
tests (`CLAUDE.md`). Fix `crates/h3wasm/tests/web.rs` only if it compares whole label maps.
Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git commit -m "Add strongest and main hero army strength, with chart descriptions" -- crates/h3dataset crates/h3wasm/tests/web.rs
```

### Task 3: The description under the title and in the PNG

**Files:**
- Modify: `web/src/lib/export.ts`, `web/src/components/ChartView.svelte`
- Test: `web/tests/unit/export.test.ts`, `web/tests/unit/sections.test.ts`

**Interfaces:**
- Consumes: `StatInfo.description: string | null` (Task 2, regenerated by `npm test`).
- Produces: `export function chartTitle(dataset: Dataset, stat: StatInfo, chartType: ChartType):
  { text: string; subtext: string }`, used by `chartPng`.

`text` is today's title: `stat.name`, or `"<name>, share of the total"` in the stacked view.
`subtext` is the map name (`printable(dataset.map.name)`), then `"\n"` and the description when
there is one.

- [ ] **Step 1: Write the failing tests**

In `export.test.ts`, with `dataset(RESOURCES)` from `./saves`:
- `chartTitle` of `mainHeroArmyValue` in the lines view: `{ text: "Main hero army strength",
  subtext: "SaveGameTester_Resources\nArmy strength of each player's most experienced hero." }`.
- `chartTitle` of `gold`: subtext is the map name alone.
- A `StatInfo` from a remembered game without the field (`{ ...gold, description: undefined }`
  cast through `unknown`): subtext is the map name alone, with no `"undefined"`.
- In the stacked view: `text` is `"Main hero army strength, share of the total"`.

In `sections.test.ts`, the category sizes become `[7, 4, 6, 1]`.

- [ ] **Step 2: Run** `npm test` from `web`. Expected: FAIL, `chartTitle` is not exported.

- [ ] **Step 3: Implement** `chartTitle` and use it in `chartPng`. In `ChartView.svelte`, under
  `<h2>`, add `{#if at.current.description}<p class="description"
  data-testid="chart-description">{at.current.description}</p>{/if}`, styled as muted, small text
  that wraps. It stays within the existing header layout.

- [ ] **Step 4: Run** `npm test` and `npm run check`. Expected: PASS, 0 warnings.

- [ ] **Step 5: Commit**

```bash
git commit -m "Show a chart's description under its title and in its PNG" -- web/src/lib/export.ts web/src/components/ChartView.svelte web/tests/unit
```

### Task 4: Marks where the main hero changes

**Files:**
- Modify: `web/src/lib/chart.ts`
- Test: `web/tests/unit/chart.test.ts`

**Interfaces:**
- Produces:
  - `export const CHANGE_MARKED_STATS: ReadonlySet<string> = new Set(["mainHeroArmyValue"]);`
  - `export function labelChanges(player: PlayerSeries, statId: string): number[]`: the day
    indexes whose label is not `null` and differs from the label of the last earlier day that has
    a label. The first labelled day is never a change.

My call (the spec says "compare with the last day that has a value"): comparing with the last
day that has a *label* also covers days without a save, and days with no heroes (value 0, no
label). A different hero after either is marked.

In `statChartOption`, for a statistic in `CHANGE_MARKED_STATS` and the lines view only, the
data point on each change day becomes `{ value, symbol: "diamond", symbolSize: compact ? 7 : 13
}` instead of the bare number. The stacked view has no marks. The look is the builder's choice
within that: it must read in both themes and in the PNG, which uses the same option.

- [ ] **Step 1: Write the failing tests**

With a handmade `PlayerSeries` (labels `[null, "Cuthbert", "Cuthbert", null, "Sanya", "Sanya",
null, "Cuthbert"]`, values `[null, 10, 20, null, 30, 30, 0, 40]`, where index 3 is a day without a
save and index 6 a day with no heroes):

```ts
it("marks each day the main hero differs from the last named hero", () => {
    expect(labelChanges(player, "mainHeroArmyValue")).toEqual([4, 7]);
});
it("marks nothing for a player whose main hero never changes", () => {
    expect(labelChanges(steady, "mainHeroArmyValue")).toEqual([]);
});
it("has no labels to compare in games remembered before labels", () => {
    expect(labelChanges({ ...player, labels: undefined } as unknown as PlayerSeries, "mainHeroArmyValue")).toEqual([]);
});
```

Then `statChartOption` on a handmade data set with that player: in the lines view, `data[4]` and
`data[7]` are objects with `symbol: "diamond"` and `value` 30 and 40, and the rest are plain
numbers or `null`. In the stacked view there are no objects. For `gold` there are no objects.

- [ ] **Step 2: Run** `npm test`. Expected: FAIL, `labelChanges` is not exported.

- [ ] **Step 3: Implement** `labelChanges`, using `playerLabel` so stored games without labels
  work, and the marked data points in `statChartOption`.

- [ ] **Step 4: Run** `npm test` and `npm run check`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git commit -m "Mark the days a player's main hero changes" -- web/src/lib/chart.ts web/tests/unit/chart.test.ts
```

### Task 5: Browser test, and the feature list

**Files:**
- Modify: `web/tests/e2e/saves.spec.ts`, `docs/features/README.md`

- [ ] **Step 1: Update the existing browser tests** for the two new charts:
  - In `CATEGORY`, add `strongestHeroArmyValue` and `mainHeroArmyValue` as `"Army"`.
  - The ZIP of all charts has 18 entries, not 16.
  - The Army chart list in the best creature test is `["Kingdom army strength", "Best creature",
    "Strongest hero army strength", "Main hero army strength"]`.

- [ ] **Step 2: Write the new browser test** `the Army category shows each player's strongest and
  main hero army strength, with the hero named`:
  - Load the five `kingdom_army_strength` saves.
  - Show `mainHeroArmyValue`. `chart-description` has the description text.
  - Green's column in `table-mainHeroArmyValue` reads `"5,019 (Rion)"` on the first row.
  - Hovering the chart shows `Rion` in the tooltip.
  - Show `strongestHeroArmyValue`. Its description is shown, and the last row reads
    `"6,629 (Rion)"` for Green.

- [ ] **Step 3: Run** `npm run test:e2e`. Expected: all pass in Chromium, Firefox and WebKit.

- [ ] **Step 4: Update `docs/features/README.md`**: remove item 1 from Planned and renumber. Add
  under Done: "Strongest and main hero army strength (Army), with the hero named and the main hero's
  changes marked; chart descriptions."

- [ ] **Step 5: Run the whole suite** (`CLAUDE.md`), then commit:

```bash
git commit -m "Test the hero army charts in the browser; move them to Done" -- web/tests/e2e/saves.spec.ts docs/features/README.md
```
