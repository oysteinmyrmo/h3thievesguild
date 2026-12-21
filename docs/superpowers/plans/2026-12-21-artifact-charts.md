# Artifact Charts Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A new Artifacts category with three charts (Artifact value, Artifact count, Best
artifact) over the artifact classes the user ticks.

**Architecture:** Rust reads, per player and day, the value, count and best artifact of each of
six classes: 18 statistics in the data set, with names and pictures for the best ones. The
frontend combines the ticked classes into the three charts the page shows, the way
`withResourcesChart` turns six resources into one chart. Pictures are downloaded from the wiki.

**Tech Stack:** Rust (`h3save`, `h3dataset`), Svelte 5, TypeScript, ECharts, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-17-artifact-charts-design.md`

## Global Constraints

- Already done, do not redo: the Sleepkeeper (ID 165, `Relic`, misc, 50,000) and its test
  (`crates/h3save/tests/sleepkeeper.rs`).
- Classes, in this order, with IDs and checkbox labels: `treasure` "Treasure", `minor` "Minor",
  `major` "Major", `relic` "Relic", `combination` "Combination", `scrolls` "Spell scrolls". All
  ticked at first except `combination`. In tooltips and image titles, lower case: "treasure",
  …, "spell scrolls".
- Data set statistics, group "Artifacts", placed after "towns" and before "mapExplored", 18 in
  all: `artifactValue<Class>`, `artifactCount<Class>`, `bestArtifact<Class>` for `<Class>` in
  `Treasure`, `Minor`, `Major`, `Relic`, `Combination`, `Scrolls`. Each `bestArtifact<Class>` has
  a label and icon. The three charts the page shows: `artifactValue` "Artifact value",
  `artifactCount` "Artifact count", `bestArtifact` "Best artifact".
- Descriptions, exactly: Artifact value "Cost of the heroes' artifacts; scrolls by spell level.";
  Artifact count "Artifacts the heroes wear or carry."; Best artifact "Each player's most
  valuable artifact."
- Values: the five classes by `ArtifactDetails::cost`. Scrolls by spell level: 1: 500, 2: 2,000,
  3: 3,000, 4: 8,000, 5: 10,000; Town Portal, Water Walk, Fly and Dimension Door: 20,000.
  A combination artifact counts once (its other slots read as empty). Not counted: war
  machines, Cannon, spell book, Grail, unknown artifact IDs, a scroll with an unknown spell.
- What counts: every artifact worn or in the backpack of every hero the player owns
  (`Player::heroes()`).
- Best artifact: highest value; ties by lowest artifact ID, and across classes by class order.
  A scroll is named "Spell scroll (<spell>)", such as "Spell scroll (Armageddon)".
- With no class ticked: "Tick a class to show it" in place of the chart, Download PNG disabled.
- Value and count tooltips: per player the total, then in parentheses the ticked classes the
  player has any of, in class order: "Red: 32,000 (major 12,000, relic 20,000)". A player with
  none shows the total alone.
- Image title: "Artifact value: major, relic". Export all: each of the three once with the
  ticked classes; none of them when no class is ticked.
- Pictures: `web/public/assets/artifacts/<Artifact::name()>.gif`, one per artifact the charts
  can name, and `SpellScroll.webp`, kept as downloaded from the pages the spec names, with a
  `SOURCE.md` modelled on `web/public/assets/creatures/SOURCE.md`. If an artifact's wiki picture
  is not a GIF, stop and ask. Shown at 32 × 32.
- Stored choice: `ChartOptions.artifactClasses`. Unknown names dropped, kept in class order; a
  missing or non-array value means the default; an empty array stays empty.
- Tests run as in `CLAUDE.md`, all green in every commit. Browser tests on your own port:
  `E2E_PORT=4174 npm run test:e2e`.

## Review Focus

1. A remembered game from before this feature has none of the 18 statistics: it opens with no
   Artifacts category and no error. Test in Task 4.
2. A picture name from storage with an extension, or a hostile one (`../x.gif`,
   `x.gif" onerror=…`), is refused as today. Test in Task 3.
3. A player out of the game: the sums keep `null` as `null` (no drop to 0 after the day of
   elimination). Test in Task 4.
4. Percentage stacked view with only Combination ticked, where most players have 0: shares, no
   division by zero, `—` for players out. Test in Task 5.
5. The arrow keys after ticking a class box step through the charts, as for the resource boxes.
   Browser test in Task 6.

## Files

- Modify `crates/h3save/src/artifacts.rs`, `crates/h3save/src/spells.rs`, `README.md`.
- Create `crates/h3save/tests/artifact_values.rs`.
- Modify `crates/h3dataset/src/stats.rs`, `crates/h3dataset/tests/dataset.rs`.
- Create `web/public/assets/artifacts/*` and `SOURCE.md`.
- Create `web/src/lib/artifacts.ts`, `web/tests/unit/artifacts.test.ts`.
- Create `web/src/components/TickBoxes.svelte`, `web/src/components/ArtifactClassPicker.svelte`.
- Modify `web/src/components/ResourcePicker.svelte` (to use `TickBoxes`), `ChartView.svelte`,
  `web/src/lib/options.ts`, `chart.ts`, `export.ts`, and their tests, `web/tests/e2e/saves.spec.ts`.
- Modify `docs/features/README.md`: move the feature to Done.

## Working alongside Army composition

Army composition is built at the same time in `C:\src\h3tg-army-composition`. Expect small
conflicts, which the tech lead resolves, in: `ChartView.svelte` (the line deriving `shown`;
`withArtifactCharts` wraps `withResourcesChart`), `export.ts` (`exportedStats`), `saves.spec.ts`
(the category list and the ZIP count), `docs/features/README.md`. Do not reshape those files
beyond what this plan needs.

---

### Task 1: Artifact and spell tables in the parser

**Files:**
- Modify: `crates/h3save/src/artifacts.rs`, `crates/h3save/src/spells.rs`, `README.md`, and any
  file using the renamed constants
- Test: `crates/h3save/tests/artifact_values.rs`

**Interfaces:**
- Produces, in `h3save` (exported from `lib.rs` like `Artifact`):
  - `pub enum ArtifactGroup { Treasure, Minor, Major, Relic, Combination, Scrolls }` with
    `pub const ALL: [ArtifactGroup; 6]` in that order.
  - `impl Artifact { pub fn display_name(self) -> Option<&'static str> }`: the in-game name
    from the wiki's Artifact page ("Centaur's Axe", "Blackshard of the Dead Knight"), for every
    named artifact except `NONE`.
  - `impl Spell { pub fn level(self) -> Option<u8>; pub fn display_name(self) -> Option<&'static str>; pub fn scroll_value(self) -> Option<u32> }`,
    levels and names from the wiki.
  - `impl ArtifactEntry { pub fn chart_value(&self) -> Option<(ArtifactGroup, u32)>; pub fn chart_name(&self) -> Option<String>; pub fn chart_icon(&self) -> Option<String> }`:
    the group and value as in Global Constraints, or `None` for anything not counted; the name
    ("Spell scroll (Armageddon)" for a scroll); the icon `artifacts/<name()>.gif`, or
    `artifacts/SpellScroll.webp` for a scroll.
  - Constants renamed: `SPIRIT_OF_OPPRESSION` ("SpiritOfOppression"),
    `ORB_OF_THE_FIRMAMENT` ("OrbOfTheFirmament"), `VIAL_OF_LIFEBLOOD` ("VialOfLifeblood").

- [ ] **Step 1: Write the failing tests** in `artifact_values.rs`:
  - `diplomats_ring_is_major_and_admirals_hat_a_combination`.
  - `scroll_values_by_spell_level`: `Spell::MAGIC_ARROW` 500, `Spell::BLESS` level 1 → 500,
    `Spell::ARMAGEDDON` (level 4) 8,000, `Spell::TOWN_PORTAL` 20,000, `Spell::FLY` 20,000,
    `Spell::WATER_WALK` 20,000, `Spell::DIMENSION_DOOR` 20,000, and one level 2, 3 and 5 spell.
  - `every_spell_has_a_level_and_a_name` and `every_artifact_has_a_name` (over `ALL`, except
    `NONE`), with no run-together words: no name has a lower-case letter directly followed by
    a capital ("CentaursAxe").
  - `not_counted`: `chart_value` is `None` for the Catapult, Ballista, Ammo Cart, First Aid
    Tent, Cannon, spell book, Grail, `Artifact(9999)`, and a scroll with spell 200.
  - `every_scroll_spell_is_in_the_artifacts_saves`: over the four `artifacts` saves, the
    spells on scrolls are every spell except `TITANS_LIGHTNING_BOLT` (69 spells).
  - `a_combination_counts_once`: in `artifacts/[hotseat] 112.GM8`, Orrin's entries with group
    `Combination` include Admiral's Hat once and Cornucopia once (`test_data/artifacts/info.txt`).

- [ ] **Step 2: Run and see them fail.** Run: `cargo test -p h3save --test artifact_values`.
  Expected: compile errors for the missing items.

- [ ] **Step 3: Implement.** Fix the two classes and the three names (update every use); add
  the name tables and spell levels from the wiki; compare each cost with the wiki's page while
  there and fix any that differ (say which in the commit body). In `README.md`, drop "Artifact
  tables do not yet include the Factory and Bulwark additions" and the rest of that sentence.

- [ ] **Step 4: Run all Rust checks.** Run: `cargo test && cargo clippy --all-targets -- -D warnings && cargo fmt --all --check`.
  Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git commit -m "Give artifacts and spells their names, scroll values and HotA classes" -- crates/h3save README.md
```

### Task 2: The 18 statistics

**Files:**
- Modify: `crates/h3dataset/src/stats.rs`
- Test: `crates/h3dataset/tests/dataset.rs`

**Interfaces:**
- Consumes: Task 1.
- Produces: the 18 statistics in `PLAYER_STATS` as in Global Constraints. Each class's three
  `StatInfo`s carry the matching description (Artifact value, count or best). Names, for the
  table and the stored game: "Artifact value (treasure)", "Artifact count (treasure)",
  "Best artifact (treasure)", and so on. `bestArtifact<Class>` reads the value of the best
  artifact (0 if none) and labels it with `chart_name` and `chart_icon`.

- [ ] **Step 1: Write the failing tests** in `dataset.rs`, on the four `artifacts` saves:
  - `artifact_statistics_follow_kingdom`: the IDs between "towns" and "mapExplored" are the 18,
    value, count and best for each class in class order (`artifactValueTreasure`,
    `artifactCountTreasure`, `bestArtifactTreasure`, `artifactValueMinor`, …).
  - `artifact_values_per_class`: for Red on day 2, the value, count and best (with label) of
    every class, worked out by hand from `test_data/artifacts/info.txt` and the cost table, with
    the sum written in a comment next to each number.
  - `scrolls_are_valued_by_spell_level`: a player and day in these saves carrying scrolls;
    the scroll value and count as worked out from `info.txt`, and the best scroll's label, such
    as "Spell scroll (Town Portal)", with icon `artifacts/SpellScroll.webp`.

- [ ] **Step 2: Run and see them fail.** Run: `cargo test -p h3dataset`. Expected: FAIL.

- [ ] **Step 3: Implement** the read and label functions (one helper per kind taking an
  `ArtifactGroup`, and closures in `PLAYER_STATS` calling it).

- [ ] **Step 4: Run all Rust checks and the WebAssembly tests**, as in `CLAUDE.md`. Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git commit -m "Read each player's artifact value, count and best artifact per class" -- crates/h3dataset
```

### Task 3: Pictures

**Files:**
- Create: `web/public/assets/artifacts/*.gif`, `SpellScroll.webp`, `SOURCE.md`
- Modify: `web/src/lib/chart.ts` (`playerIcon`), `web/tests/unit/chart.test.ts`

**Interfaces:**
- Produces: `playerIcon` accepts a name ending in `.gif`, `.webp` or `.png` and uses it as is;
  a name without an extension still gets `.png` (creatures, and games remembered before).

- [ ] **Step 1: Write the failing tests** in `chart.test.ts`:
  - "use the picture's own extension when it has one": `artifacts/CapeOfVelocity.gif` →
    `assets/artifacts/CapeOfVelocity.gif`; `creatures/BlackDragon` still → `.png`.
  - Add to the hostile-names test: `"../x.gif"`, `'x.gif" onerror="alert(1)'`, `"a.gif.png"`,
    `"x.exe"` → `null`.
  - "name pictures that are in the site, for every artifact in the test saves": every
    `bestArtifact*` icon in the `artifacts` data set (add `ARTIFACTS` to `tests/unit/saves.ts`)
    exists under `public/`.

- [ ] **Step 2: Run and see them fail.** Run (in `web`): `npx vitest run tests/unit/chart.test.ts`.

- [ ] **Step 3: Download the pictures** (every artifact with a `chart_value` class, plus the
  scroll) and write `SOURCE.md` (address of each file, the date, used pending permission, as the
  creature one says); change `playerIcon`.

- [ ] **Step 4: Run `npm test` and `npm run check`.** Expected: all pass, 0 warnings.

- [ ] **Step 5: Commit**

```bash
git commit -m "Add the artifact pictures from the wiki" -- web/public/assets/artifacts web/src/lib/chart.ts web/tests/unit
```

### Task 4: The three charts from the ticked classes

**Files:**
- Create: `web/src/lib/artifacts.ts`, `web/tests/unit/artifacts.test.ts`
- Modify: `web/src/lib/options.ts`, `web/tests/unit/storage.test.ts`

**Interfaces:**
- Produces (in `artifacts.ts`):
  - `export const ARTIFACT_CLASSES = ["treasure", "minor", "major", "relic", "combination", "scrolls"] as const;`
    `export type ArtifactClass = (typeof ARTIFACT_CLASSES)[number];`
    `export const ARTIFACT_CLASS_NAMES: Record<ArtifactClass, string>` (the checkbox labels);
    `export const DEFAULT_ARTIFACT_CLASSES: ArtifactClass[]` (all but combination).
  - `export const ARTIFACT_CHARTS = { value: "artifactValue", count: "artifactCount", best: "bestArtifact" } as const;`
    `export function isArtifactChart(id: string | undefined): boolean`.
  - `export function cleanArtifactClasses(value: unknown): ArtifactClass[]`.
  - `export function withArtifactCharts(dataset: Dataset, ticked: readonly ArtifactClass[]): Dataset`:
    the 18 replaced by the three, where the first of them was, each `{ ...firstOfItsKind, id, name }`.
    Value and count: the sum of the ticked classes; best: the highest of the ticked, with
    `labels.bestArtifact` and `icons.bestArtifact` from the winning class (first class on a
    tie, `null` label when the value is 0). A day is `null` when all six rows are `null`; every
    day is `null` when nothing is ticked. Players keep the 18 rows (the tooltip reads them).
    Unchanged when the data set has none of the 18. Does not change its input.
  - `export function artifactsTitle(stat: StatInfo, ticked: readonly ArtifactClass[]): string`:
    "Artifact value: major, relic".
  - In `options.ts`: `ChartOptions.artifactClasses: ArtifactClass[]`, default
    `DEFAULT_ARTIFACT_CLASSES`, cleaned with `cleanArtifactClasses`.

- [ ] **Step 1: Write the failing tests** in `artifacts.test.ts` (on the `ARTIFACTS` data set and
  made-up ones): the three replace the 18 in place, Artifacts after Kingdom; sums of ticked
  classes; best of the ticked with its label and icon; `null` kept for a player out after the
  day of elimination; nothing ticked → all `null`; a data set without the 18 is returned as is;
  `cleanArtifactClasses` (unknown dropped, order, non-array → default, `[]` stays `[]`); the
  title. In `storage.test.ts`: stored options without `artifactClasses` give the default.

- [ ] **Step 2: Run and see them fail.** Run (in `web`): `npx vitest run tests/unit/artifacts.test.ts tests/unit/storage.test.ts`.

- [ ] **Step 3: Implement.**

- [ ] **Step 4: Run `npm test` and `npm run check`.** Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git commit -m "Combine the ticked artifact classes into three charts" -- web/src/lib web/tests/unit
```

### Task 5: Tooltips, image titles and export

**Files:**
- Modify: `web/src/lib/chart.ts`, `web/src/lib/export.ts`, `web/tests/unit/chart.test.ts`,
  `web/tests/unit/export.test.ts`

**Interfaces:**
- Consumes: Task 4.
- Produces: `ChartSettings.artifactClasses?: readonly ArtifactClass[]` (default
  `DEFAULT_ARTIFACT_CLASSES`) passed to the tooltip; `chartTitleText(stat, chartType, resources, artifactClasses)`
  and `exportedStats(dataset, resources, artifactClasses)` gain the last parameter, defaulting
  to `DEFAULT_ARTIFACT_CLASSES`.

- [ ] **Step 1: Write the failing tests**: tooltip "Red: <strong>32,000</strong> (major 12,000,
  relic 20,000)" style for value and count with only ticked, non-zero classes (use real numbers
  from the `ARTIFACTS` data set); the total alone for a player with none; Best artifact tooltip
  shows the picture and name as Best creature does; the stacked view with only `combination`
  ticked gives shares and `—` for a player out; image title "Artifact value: major, relic" and
  ", share of the total" after it in the stacked view; export all has the three once, and none
  with nothing ticked.

- [ ] **Step 2: Run and see them fail.** Run (in `web`): `npx vitest run tests/unit/chart.test.ts tests/unit/export.test.ts`.

- [ ] **Step 3: Implement.**

- [ ] **Step 4: Run `npm test` and `npm run check`.** Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git commit -m "Break artifact tooltips down by ticked class, and name the classes in image titles" -- web/src/lib web/tests/unit
```

### Task 6: The checkboxes and the page

**Files:**
- Create: `web/src/components/TickBoxes.svelte`, `web/src/components/ArtifactClassPicker.svelte`
- Modify: `web/src/components/ResourcePicker.svelte`, `web/src/components/ChartView.svelte`,
  `web/tests/e2e/saves.spec.ts`, `docs/features/README.md`

**Interfaces:**
- Produces: `TickBoxes.svelte`, props
  `{ label: string; items: { id: string; name: string; icon?: string }[]; ticked: readonly string[]; testid: string; onchange: (ticked: string[]) => void }`:
  the row of checkbox chips `ResourcePicker` has today (same look, `role="group"`,
  `aria-label={label}`, `data-testid={`${testid}-${id}`}`, picture only when `icon` is given,
  `onchange` with the ticked IDs in item order). `ResourcePicker` becomes a thin wrapper, its
  label, test IDs and look unchanged. `ArtifactClassPicker`: label "Artifact classes to show",
  test IDs `artifact-class-<id>`, no pictures.
- In `ChartView.svelte`: `shown` is `withArtifactCharts(withResourcesChart(...), game.options.artifactClasses)`;
  on the three artifact charts the picker sits above the chart in `.plot`, as the resource
  one does; with nothing ticked, `<p class="empty" data-testid="no-artifact-classes">Tick a class to show it</p>`.

- [ ] **Step 1: Write the failing browser test** "the Artifacts category shows the ticked
  classes" with the four `artifacts` saves: the category list is Economy, Army, Kingdom,
  Artifacts, Map; the Artifacts charts are Artifact value, Artifact count, Best artifact; five
  boxes ticked, Combination not; unticking all but Relic changes Red's day-2 value in the table
  to the relic value; unticking Relic too shows "Tick a class to show it" and disables Download
  PNG; Best artifact's tooltip shows a loaded artifact picture; after ticking a box, the right
  arrow key goes to the next chart. Update the existing tests whose category list, Previous and
  Next names or ZIP count (13 → 16) change, and keep every resource checkbox test passing
  unchanged.

- [ ] **Step 2: Run it and see it fail.** Run (in `web`): `E2E_PORT=4174 npx playwright test -g "Artifacts"`.

- [ ] **Step 3: Implement** the components and the `ChartView` changes.

- [ ] **Step 4: Run the whole suite** as in `CLAUDE.md`, browser tests with `E2E_PORT=4174`.
  Expected: all pass, 0 warnings.

- [ ] **Step 5: Move the feature to Done** in `docs/features/README.md`: remove "Artifact charts"
  from Planned (renumber), add to Done: "Artifact charts (Artifacts): value, count and best
  artifact over the ticked classes, with pictures."

- [ ] **Step 6: Commit**

```bash
git commit -m "Add the Artifacts category, with class checkboxes" -- web docs/features/README.md
```
