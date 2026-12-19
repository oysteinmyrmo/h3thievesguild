# Choose Resources with Checkboxes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** In Economy, replace the six single-resource charts with one Resources chart that
shows the sum of the ticked resources, with a breakdown in the tooltip, and give Gold's tooltip
the gold picture.

**Architecture:** Frontend only. A pure function turns the loaded data set into the one the
page shows: the six resource statistics become one `resources` statistic whose values are the
sum of the ticked resources. Everything downstream (categories, Previous and Next, the chart,
the table, export) works on that data set unchanged. The ticked resources are part of
`ChartOptions`.

**Tech Stack:** Svelte 5, TypeScript, ECharts, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-16-resource-checkboxes-design.md`

## Global Constraints

- No Rust change. The data set keeps its six resource statistics (`wood`, `ore`, `mercury`,
  `sulfur`, `crystal`, `gems`); the sum is computed in the frontend.
- Checkbox order, the game's: wood, mercury, ore, sulfur, crystal, gems. All ticked at first.
- The Resources chart sits right after Gold in Economy, where the resource charts were. Its ID
  is `resources` and its name "Resources".
- With no box ticked: the text "Tick a resource to show it", no chart.
- PNG title: "Resources: " and the ticked resources in lower case, in game order, joined by
  ", ", such as "Resources: wood, ore". Export all includes Resources once, with the ticked
  resources, and leaves it out when none is ticked. Exporting the chart alone is not offered then.
- Pictures in `web/public/assets/resources/`: `gold.webp`, `wood.webp`, `mercury.webp`,
  `ore.webp`, `sulfur.webp`, `crystal.webp` and `gems.webp`, downloaded unchanged from the
  addresses in the spec. Find the gold address on the wiki's `File:Resource_gold.webp` page. Add
  a `SOURCE.md` modelled on `web/public/assets/creatures/SOURCE.md`. Shown at 32 × 32, like the
  creature pictures.
- Stored choice: `ChartOptions.resources`. Unknown names are dropped, duplicates removed, kept in
  game order. A missing or non-array value means all ticked. An empty array stays empty.
- Tests run as in `CLAUDE.md`, all green in every commit.

## Review Focus

1. A bookmarked or remembered address naming a single resource (`#/saves/wood`) opens the
   Resources chart, not Gold. Test in Task 3.
2. A player out of the game on a day: the dataset gives 0 on the day of elimination and `null`
   after. The sum keeps `null` as `null` and does not turn it into 0. Test in Task 1.
3. Hidden players: the tooltip breakdown lists only the visible players. Test in Task 2.
4. The stacked view with resources ticked: shares of the sum, and `—` for a player out of the
   game. Test in Task 2.
5. A remembered game from before this feature loads with all resources ticked (no stored
   `resources`). Test in Task 1.

## Files

- Create `web/src/lib/resources.ts`: the resource list, the transform, the title, the pictures.
- Create `web/src/components/ResourcePicker.svelte`: the checkbox row.
- Create `web/public/assets/resources/*.webp` and `SOURCE.md`.
- Create `web/tests/unit/resources.test.ts`.
- Modify `web/src/lib/options.ts`: `ChartOptions.resources`, cleaning.
- Modify `web/src/lib/chart.ts`: `ChartSettings.resources`, the tooltips.
- Modify `web/src/lib/export.ts`: the PNG title, export all.
- Modify `web/src/components/ChartView.svelte`: the shown data set, the picker, the message.
- Modify `web/tests/unit/chart.test.ts`, `web/tests/unit/storage.test.ts`,
  `web/tests/unit/export.test.ts`, `web/tests/e2e/saves.spec.ts`.
- Modify `docs/features/README.md`: move the feature to Done.

---

### Task 1: The Resources statistic and the stored choice

**Files:**
- Create: `web/src/lib/resources.ts`, `web/tests/unit/resources.test.ts`
- Modify: `web/src/lib/options.ts`
- Test: `web/tests/unit/resources.test.ts`, `web/tests/unit/storage.test.ts`

**Interfaces:**
- Produces (in `resources.ts`):
  - `export const RESOURCE_IDS = ["wood", "mercury", "ore", "sulfur", "crystal", "gems"] as const;`
  - `export type ResourceId = (typeof RESOURCE_IDS)[number];`
  - `export const RESOURCE_NAMES: Record<ResourceId, string>`: "Wood", "Mercury", "Ore", "Sulfur",
    "Crystal", "Gems".
  - `export const RESOURCES_STAT_ID = "resources";`
  - `export function cleanResources(value: unknown): ResourceId[]`
  - `export function withResourcesChart(dataset: Dataset, ticked: readonly ResourceId[]): Dataset`
  - `export function resourcesTitle(ticked: readonly ResourceId[]): string`
  - `export function resourceIcon(id: "gold" | ResourceId): string`, returning
    `assets/resources/<id>.webp`.
  - `export function showsResources(statId: string | undefined): string | undefined`: maps any of
    the six resource IDs to `RESOURCES_STAT_ID`, and returns anything else unchanged.
- Produces (in `options.ts`): `ChartOptions.resources: ResourceId[]`, `DEFAULT_OPTIONS.resources
  = [...RESOURCE_IDS]`, and `cleanOptions` cleaning it with `cleanResources`.

`withResourcesChart` returns a new data set and never changes its input:
- `playerStats`: the six resource statistics are removed, and one statistic is inserted where the
  first of them was. Build it by spreading the `wood` statistic, `{ ...wood, id:
  RESOURCES_STAT_ID, name: "Resources" }`, so any field `StatInfo` has or gains, such as
  `description` from the hero army feature, carries over.
- Each player gets `values.resources`. On each day it is `null` if all six resource rows are
  `null`, otherwise the sum of the ticked rows. With nothing ticked it is all `null`.
- Players keep their six resource rows, which the tooltip reads.

- [ ] **Step 1: Write the failing tests**

In `resources.test.ts`, with `dataset(RESOURCES)` (`test_data/resources`, values in its `info.txt`):

```ts
it("sums every resource when all are ticked", () => {
    const shown = withResourcesChart(dataset(RESOURCES), RESOURCE_IDS);
    expect(red(shown).values.resources).toEqual([10, 58, 98]);
});
it("sums only the ticked resources", () => {
    expect(red(withResourcesChart(dataset(RESOURCES), ["wood", "ore"])).values.resources).toEqual([5, 31, 40]);
});
it("keeps days without a save, and days after a player is out, empty", () => {
    const gap = withResourcesChart(dataset([RESOURCES[0]!, RESOURCES[2]!]), RESOURCE_IDS);
    expect(red(gap).values.resources).toEqual([10, null, 98]);
    // Blue is vanquished on day 3: 0 that day, as for every statistic.
    expect(player(withResourcesChart(dataset(RESOURCES), RESOURCE_IDS), "blue").values.resources).toEqual([5, 54, 0]);
});
it("replaces the six resource charts with Resources right after Gold", () => {
    const ids = withResourcesChart(dataset(RESOURCES), RESOURCE_IDS).playerStats.map((s) => s.id);
    expect(ids.slice(0, 3)).toEqual(["gold", "resources", "armyStrength"]);
    expect(ids.filter((id) => RESOURCE_IDS.includes(id as ResourceId))).toEqual([]);
});
it("shows nothing when no resource is ticked", () => {
    expect(red(withResourcesChart(dataset(RESOURCES), [])).values.resources).toEqual([null, null, null]);
});
it("leaves the loaded data set as it was", () => { /* the input's playerStats still has wood */ });
it("names the ticked resources in the title, in game order", () => {
    expect(resourcesTitle(["wood", "ore"])).toBe("Resources: wood, ore");
    expect(resourcesTitle(RESOURCE_IDS)).toBe("Resources: wood, mercury, ore, sulfur, crystal, gems");
});
it("cleans a stored choice", () => {
    expect(cleanResources(undefined)).toEqual([...RESOURCE_IDS]);
    expect(cleanResources("wood")).toEqual([...RESOURCE_IDS]);
    expect(cleanResources(["ore", "gold", "wood", "ore", 3])).toEqual(["wood", "ore"]);
    expect(cleanResources([])).toEqual([]);
});
it("opens Resources for an address naming a single resource", () => {
    expect(showsResources("wood")).toBe("resources");
    expect(showsResources("gold")).toBe("gold");
    expect(showsResources(undefined)).toBeUndefined();
});
```

Blue's sums: day 1 `0+0+5+0+0+0 = 5`, day 2 `0+12+23+0+8+11 = 54`. Check them against
`info.txt` before relying on them.

In `storage.test.ts`, under "remembering the chart options":
- Options stored before there were resources come back with all six ticked.
- `{ resources: ["gems", "nope"] }` comes back as `["gems"]`.

- [ ] **Step 2: Run** `npm test` from `web`. Expected: FAIL, `../../src/lib/resources` not found.

- [ ] **Step 3: Implement** `resources.ts` and the `options.ts` changes.

- [ ] **Step 4: Run** `npm test` and `npm run check`. Expected: PASS, 0 warnings.

- [ ] **Step 5: Commit**

```bash
git add web/src/lib/resources.ts web/tests/unit/resources.test.ts
git commit -m "Sum the ticked resources into one Resources statistic" -- web/src/lib/resources.ts web/src/lib/options.ts web/tests/unit
```

### Task 2: Pictures and tooltips

**Files:**
- Create: `web/public/assets/resources/{gold,wood,mercury,ore,sulfur,crystal,gems}.webp`, `web/public/assets/resources/SOURCE.md`
- Modify: `web/src/lib/chart.ts`
- Test: `web/tests/unit/chart.test.ts`

**Interfaces:**
- Consumes: `RESOURCE_IDS`, `RESOURCE_NAMES`, `RESOURCES_STAT_ID`, `resourceIcon`,
  `withResourcesChart` (Task 1).
- Produces:
  - `ChartSettings.resources?: readonly ResourceId[]`, all when absent.
  - `tooltipHtml(dataset, statId, dayIndex, players, names = {}, share = false, resources:
    readonly ResourceId[] = RESOURCE_IDS)`, and `statChartOption` passing `settings.resources`.

Tooltip content (the look is the builder's choice, in the existing `tooltip-grid` style):
- **Gold:** the labelled grid layout, each player's row with the `gold` picture and the value.
- **Resources:** per player, the name and the total (the share first in the stacked view, as
  today). Then one row per ticked resource, in game order, with its picture, its name and that
  player's count that day. A ticked resource the player has none of shows 0. Nothing for
  unticked resources. A player out of the game shows the total as today (`—` in the stacked
  view) and no breakdown rows.
- Pictures: `<img class="tooltip-icon" src="assets/resources/<id>.webp" alt="" width="32"
  height="32">`, as the creature pictures.

- [ ] **Step 1: Download the pictures** into `web/public/assets/resources/`, keeping the bytes
  as downloaded. Write `SOURCE.md`: where each came from and when, that they are unchanged, and
  the rights paragraph as in the creatures' `SOURCE.md`, also naming the tooltip code to change
  if the owners ask for removal. Check each file starts with `RIFF....WEBP`.

- [ ] **Step 2: Write the failing tests** in `chart.test.ts`:

```ts
it("lists only the ticked resources under each player's total, in game order, with pictures", () => {
    const shown = withResourcesChart(dataset(RESOURCES), ["ore", "wood"]);
    const html = tooltipHtml(shown, "resources", 1, shown.players, {}, false, ["wood", "ore"]);
    // Red on day 2: wood 15, ore 16, total 31.
    expect(html).toContain("31");
    expect(html.indexOf("assets/resources/wood.webp")).toBeLessThan(html.indexOf("assets/resources/ore.webp"));
    expect(html).not.toContain("mercury.webp");
});
it("shows 0 for a ticked resource a player has none of", () => { /* Blue's wood on day 2 */ });
it("lists only the visible players", () => { /* players without blue: no "Blue:" in the html */ });
it("shows shares of the sum in the stacked view, with a dash for a player who is out", () => { /* day 3, blue */ });
it("shows the gold picture with each player's gold", () => {
    const html = tooltipHtml(dataset(RESOURCES), "gold", 0, dataset(RESOURCES).players);
    expect(html.match(/assets\/resources\/gold\.webp/g)).toHaveLength(8);
});
it("checks that every resource picture is in the site", () => {
    // As the creature picture test does: each resourceIcon("…") file exists under web/public.
});
```

- [ ] **Step 3: Run** `npm test`. Expected: FAIL on the new tests.

- [ ] **Step 4: Implement** the tooltip changes in `chart.ts`.

- [ ] **Step 5: Run** `npm test` and `npm run check`. Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add web/public/assets/resources
git commit -m "Show resource pictures in the Gold and Resources tooltips" -- web/public/assets/resources web/src/lib/chart.ts web/tests/unit/chart.test.ts
```

### Task 3: The checkbox row, the message and export

**Files:**
- Create: `web/src/components/ResourcePicker.svelte`
- Modify: `web/src/components/ChartView.svelte`, `web/src/lib/export.ts`
- Test: `web/tests/unit/export.test.ts`

**Interfaces:**
- Consumes: everything from Tasks 1 and 2.
- Produces: in `ChartView.svelte`, `const shown = $derived(withResourcesChart(dataset,
  game.options.resources))`. `shown` replaces `dataset` for `categories`, `StatChart`, `chartPng`
  and `chartsZip`. `position(cats, showsResources(stat))` replaces `position(cats, stat)`.

The PNG title: wherever `export.ts` chooses the title text, the `resources` statistic uses
`resourcesTitle(settings.resources ?? RESOURCE_IDS)` in place of `stat.name`. The stacked view
adds ", share of the total" as for other charts. If the hero army feature is already on main,
this is inside its `chartTitle` function. `chartsZip` skips `resources` when no resource is
ticked.

`ResourcePicker.svelte` shows the six checkboxes in game order, each with its 32 × 32 picture and
name, as one labelled group (`role="group"`, `aria-label="Resources"`), and wraps on narrow
widths. Each checkbox has `data-testid="resource-<id>"`, and toggling one calls
`game.setOptions({ resources })` with the new list in game order. In `ChartView`, when the
current chart is `resources`:
- the picker sits above the chart;
- with nothing ticked, `<p data-testid="no-resources">Tick a resource to show it</p>` takes the
  chart's place, and the "Download PNG" button is disabled.

- [ ] **Step 1: Write the failing tests** in `export.test.ts`:
  - The title of `resources` with wood and ore ticked is "Resources: wood, ore". In the stacked
    view it is "Resources: wood, ore, share of the total".
  - The names of the charts export all would draw, for `withResourcesChart(…, [])`, include no
    Resources. If `chartsZip` is hard to test without a canvas, pull the list into `export
    function exportedStats(dataset: Dataset, resources: readonly ResourceId[]): StatInfo[]` and
    test that.

- [ ] **Step 2: Run** `npm test`. Expected: FAIL.

- [ ] **Step 3: Implement** the export changes, `ResourcePicker.svelte`, and the `ChartView` changes.

- [ ] **Step 4: Run** `npm test` and `npm run check`. Expected: PASS, 0 warnings.

- [ ] **Step 5: Commit**

```bash
git add web/src/components/ResourcePicker.svelte
git commit -m "Tick the resources to show in the Resources chart" -- web/src/components web/src/lib/export.ts web/tests/unit/export.test.ts
```

### Task 4: Browser tests, and the feature list

**Files:**
- Modify: `web/tests/e2e/saves.spec.ts`, `docs/features/README.md`

- [ ] **Step 1: Update the existing browser tests**:
  - In `CATEGORY`, replace the six resources with `resources: "Economy"`.
  - The ZIP of all charts has 11 entries, not 16. If the hero army feature is already on main,
    it is 13.
  - The single-chart download test that saves "… - Wood.png" saves the Resources chart instead,
    named "SaveGameTester_Resources - Resources.png".

- [ ] **Step 2: Write the new browser test** `the Resources chart sums the ticked resources`:
  - Load the `RESOURCES` saves and choose Economy. The chart list is `["Gold", "Resources"]`.
  - Show Resources. Six checkboxes in game order, all ticked.
  - Red's first-row cell in `table-resources` is `"10"`. Untick everything except wood and ore,
    and it is `"5"`.
  - Hover the chart: the tooltip has exactly two resource pictures, wood then ore.
  - Untick all: `no-resources` is visible and the download button is disabled.
  - Tick ore, reload the page: ore alone is ticked, and Red's cell is `"5"`.
  - Going to `#/saves/wood` shows the Resources chart.

- [ ] **Step 3: Run** `npm run test:e2e`. Expected: all pass in all three browsers.

- [ ] **Step 4: Update `docs/features/README.md`**: remove "Choose resources with checkboxes"
  from Planned and renumber. Add under Done: "Resources chart (Economy): tick the resources to
  sum, with pictures in the tooltips."

- [ ] **Step 5: Run the whole suite** (`CLAUDE.md`), then commit:

```bash
git commit -m "Test the Resources chart in the browser; move it to Done" -- web/tests/e2e/saves.spec.ts docs/features/README.md
```
