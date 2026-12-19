# Handicap Calculator Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The first calculator: at `#/calculators/handicap`, each player's starting resources and
the transfers between players, from their handicaps. The numbers match the C++ Handicap tool in
homm3webtools exactly (phase 1 of the spec).

**Architecture:** A new crate `crates/h3calc` holds the rules, ported from
`C:\src\homm3webtools\handicap.cpp` with `f32` in the same order of operations. It is checked
against golden values from the C++ run natively. `h3wasm` exposes it. The Svelte page handles
the inputs, remembers them, shuffles the turn order, and shows the results. The Calculators
section gets an address per calculator, and the sidebar entry opens it.

**Tech Stack:** Rust 2024, serde, tsify, wasm-bindgen, Svelte 5, TypeScript, Vitest, Playwright.
MSVC (Visual Studio Build Tools 2022, found with `vswhere`) for the throwaway C++ harness.

**Specs:** `docs/superpowers/specs/2026-12-17-handicap-calculator-design.md` and
`docs/superpowers/specs/2026-12-17-calculators-design.md`

## Global Constraints

- Phase 1 only: no change to the numbers, including the rounding, the 0.99 cut-off and the
  1-unit transfers. Phase 2 fixes are decided with the user later.
- No in-game handicap. The C++ runs with all `inGameHandicaps` at 0.
- Handicaps are tenths, 0 to 10, given to Rust as integers. The `f32` handicap is
  `f32::from(tenths) / 10.0`, which equals the C++'s `floor(h * 10.0f) / 10.0f`.
- Difficulties: Easy, Normal, Hard, Expert (default), Impossible. Start gold 30000, 20000,
  15000, 10000, 0. Normal resource 30, 20, 15, 10, 0. Magic resource 15, 10, 7, 4, 0.
- Players: 2 to 8 (default 3), in turn order, coloured Red, Blue, Tan, Green, Orange, Purple,
  Teal, Pink. Names default "Player 1" to "Player 8".
- Result text, exactly:
  - "Day 1 marketplace: Yes" or "No" (Yes when the handicap is above 0).
  - "Starting resources" with gold, normal resource and magic resource.
  - Transfer lines like "Transfer to Blue (Player 2): 5320 gold, 11 normal resource, 12 magic
    resource". A part that is 0 is left out. Numbers have no thousands separator.
  - The credit line "Based on the Handicap tool in homm3webtools by Stephen Sheehy."
- Inputs remembered in the browser, with a "Reset" button for the defaults.
- One column on narrow screens: the inputs, then the results. The app shell keeps its 960 px
  minimum width; real phone layout is a later feature. The page itself must not need more than
  the width it is given.
- `h3calc` denies the same Clippy lints as `h3dataset` (indexing, unwrapping, panics, integer
  arithmetic side effects) outside tests. Float arithmetic is fine.
- The Calculators entry lists only built calculators.
- Tests run as in `CLAUDE.md`, all green in every commit.

## Review Focus

1. Impossible difficulty: start gold 0 gives −3000 gold and −5 normal resource before handicaps.
   The C++ shows the negative numbers, and so does the port. Test in Task 2, from the golden
   values.
2. A stored input from an older or damaged visit: unknown difficulty, player count 1 or 9, a
   handicap of 0.35 or "x", names that aren't text. Each falls back to its default. Test in
   Task 4.
3. Lowering the number of players and raising it again keeps the names and handicaps of the
   players in between. Store all eight. Test in Task 4.
4. A name with HTML or `{braces}` in it shows as typed. Svelte escapes text, so don't use
   `{@html}`. Test in Task 5.
5. All handicaps 0: no transfers, and "Day 1 marketplace: No" for everyone. Test in Task 2 and
   Task 5.

## Files

- Create `crates/h3calc/Cargo.toml`, `crates/h3calc/src/lib.rs`,
  `crates/h3calc/src/handicap.rs`.
- Create `crates/h3calc/tests/handicap.rs`, `crates/h3calc/tests/golden/handicap.json`.
- Modify `Cargo.toml` (workspace members), `crates/h3wasm/Cargo.toml`,
  `crates/h3wasm/src/lib.rs`, `crates/h3wasm/tests/web.rs`.
- Create `web/src/lib/handicap.ts`, `web/src/components/HandicapCalculator.svelte`.
- Modify `web/src/lib/router.svelte.ts`, `web/src/components/CalculatorsPage.svelte`,
  `web/src/components/Sidebar.svelte`, `web/src/lib/storage.ts`.
- Create `web/tests/unit/handicap.test.ts`. Modify `web/tests/unit/route.test.ts`,
  `web/tests/e2e/saves.spec.ts` (its "Coming soon" check). Create
  `web/tests/e2e/calculators.spec.ts`.
- Modify `README.md` (Layout table: `h3calc`), `docs/features/README.md`.

---

### Task 1: Golden values from the C++

**Files:**
- Create: `crates/h3calc/tests/golden/handicap.json`
- The harness lives outside the repository, in a new temporary folder, and is not committed.

The harness is `harness.cpp`. It copies `calculateResourceAmounts` from
`C:\src\homm3webtools\handicap.cpp` (lines 206–355) **verbatim**, with the globals it uses
(lines 12–38), and without ImGui, `Handicap()` and `randomiseTurnOrder()`. A `main` runs every
case below: for each one it sets `difficulty`, `numPlayers`, `handicaps[i] = (float)t / 10.0f`
and `inGameHandicaps[i] = 0`, zeroes the transfer arrays, calls `calculateResourceAmounts()`,
and prints one JSON object. Values are printed with `%.0f`. They are whole numbers in `float`,
some negative.

Cases (handicaps in tenths, turn order):

| Setup ID | Handicaps |
| --- | --- |
| `zero` | 0, 0, 0 |
| `equal` | 3, 3, 3 |
| `different` | 0, 2, 5 |
| `full` | 10, 0, 4 |
| `two` | 0, 6 |
| `four` | 1, 2, 3, 4 |
| `eight` | 0, 1, 2, 3, 4, 5, 6, 7 |

Every setup at every difficulty (35 cases, IDs like `expert-four`), plus `expert-one-unit`:
Expert with 6, 2, 10.

JSON shape (the Rust test reads this):

```json
{ "source": "homm3webtools handicap.cpp calculateResourceAmounts, MSVC /O2 /fp:precise, x64",
  "cases": [
    { "id": "expert-one-unit", "difficulty": "expert", "handicaps": [6, 2, 10],
      "players": [ { "gold": 6999, "normal": 14, "magic": 15 }, … ],
      "transfers": [ { "from": 0, "to": 1, "gold": 1, "normal": 1, "magic": 1 }, … ] } ] }
```

`transfers` lists each `(i, j)` with any of the three amounts above 0, in the C++ loop order
(`i`, then `j`). The amounts that are 0 are written as 0.

- [ ] **Step 1: Write the harness** in a new temporary folder (such as `%TEMP%\handicap-harness`).

- [ ] **Step 2: Build it** with MSVC from a Developer prompt: `vcvars64.bat` is under the
  `vswhere -latest -products * -property installationPath` folder, in `VC\Auxiliary\Build`.
  Run `cl /nologo /EHsc /O2 /fp:precise harness.cpp`. Do not use `/fp:fast` or
  `/fp:contract`: contracting `a * b + c` into one instruction changes the rounding, and the
  site's WebAssembly build never contracts.

- [ ] **Step 3: Run it** and write the output to `crates/h3calc/tests/golden/handicap.json`.

- [ ] **Step 4: Check the known case.** In `expert-one-unit`, Red (index 0) has 6999 gold, 14
  normal and 15 magic, and there is a transfer from 0 to 1 of 1, 1 and 1. If the C++ gives
  something else, keep the C++ numbers and report it to the tech lead: the spec's example came
  from an approximate Python copy.

- [ ] **Step 5: Commit** the JSON only:

```bash
git add crates/h3calc/tests/golden/handicap.json
git commit -m "Add golden handicap results from the C++ tool" -- crates/h3calc/tests/golden/handicap.json
```

### Task 2: The `h3calc` crate and the port

**Files:**
- Create: `crates/h3calc/Cargo.toml`, `crates/h3calc/src/lib.rs`, `crates/h3calc/src/handicap.rs`
- Modify: `Cargo.toml`
- Test: `crates/h3calc/tests/handicap.rs`

**Interfaces:**
- Produces (in `h3calc::handicap`, re-exported from the crate root):

```rust
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Difficulty { Easy, Normal, Hard, Expert, Impossible }

/// Gold, normal resource (wood and ore together) and magic resource (the four rare ones together).
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
pub struct Amounts { pub gold: i32, pub normal: i32, pub magic: i32 }

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct PlayerResult { pub marketplace: bool, pub resources: Amounts }

/// `from` gives `to` the amounts; both are indexes in turn order.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
pub struct Transfer { pub from: usize, pub to: usize, pub amounts: Amounts }

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct HandicapResult { pub players: Vec<PlayerResult>, pub transfers: Vec<Transfer> }

#[derive(Clone, Debug, PartialEq, Eq, Deserialize)]
pub struct HandicapInput { pub difficulty: Difficulty, pub handicaps: Vec<u8> }

/// With `impl Display` and `impl std::error::Error` written by hand (no new dependency).
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum HandicapError { PlayerCount(usize), Handicap(u8) }

pub fn calculate(input: &HandicapInput) -> Result<HandicapResult, HandicapError>;
```

  Error messages: "A game has 2 to 8 players, not {n}." and "A handicap is 0.0 to 1.0, not {t/10}."
  All of these types derive `tsify::Tsify` behind a `typescript` feature, set up as in
  `crates/h3dataset/Cargo.toml` (optional `tsify` and `wasm-bindgen`), with `serde(rename_all =
  "camelCase")` on the structs.

The port follows `calculateResourceAmounts` line by line in `f32`: the same operations in the
same order, `f32::floor` for `floor`, `%` (`f32` remainder, the same as C's `fmod`) for
`fmod(x, 1.0f)`, and `> 0.99` for the cut-off. `playerStartGold -= 3000.0` and the other `double`
constants are exact in `f32`, so plain `f32` arithmetic matches. Use fixed arrays of 8 with
`get`/`get_mut` or iterators. Indexing is denied. Convert to `i32` only at the end, with
`#[expect(clippy::cast_possible_truncation, reason = "…whole numbers within ±100000…")]`.

- [ ] **Step 1: Write the failing tests** in `crates/h3calc/tests/handicap.rs`:

```rust
#[test]
fn matches_the_cpp_tool_for_every_golden_case() {
    // Reads tests/golden/handicap.json (serde_json, a dev-dependency) and compares players and
    // transfers of each case, naming the case ID on failure.
}

#[test]
fn red_sends_blue_one_of_each_from_rounding() {
    let result = calculate(&HandicapInput { difficulty: Difficulty::Expert, handicaps: vec![6, 2, 10] }).unwrap();
    // As the golden value says. Phase 2 removes this transfer.
    assert_eq!(result.players[0].resources, Amounts { gold: 6999, normal: 14, magic: 15 });
}

#[test]
fn no_handicaps_mean_no_transfers_and_no_marketplace() { /* every difficulty, 2..=8 players */ }

#[test]
fn the_results_add_up_to_the_starts() {
    // For every difficulty, 2..=8 players, and 500 handicap sets from a fixed-seed LCG (no rand
    // crate): per resource, the sum of results equals the sum of starts (start gold - 3000,
    // normal * 2 - 5, magic * 4, per player). Setups where the 0.99 cut-off loses a unit are
    // listed in KNOWN_SHORT with the shortfall and a "phase 2" comment; the test checks those
    // are exactly short by that much.
}

#[test]
fn nobody_both_sends_and_receives_a_resource() { /* same setups */ }

#[test]
fn player_count_and_handicap_are_checked() {
    // 1 and 9 players, and a handicap of 11, are errors with the messages above.
}
```

- [ ] **Step 2: Run** `cargo test -p h3calc`. Expected: FAIL, the crate has no `calculate`. (Add
  the crate to the workspace `members` first, with an empty `lib.rs`.)

- [ ] **Step 3: Implement** `crates/h3calc/src/handicap.rs`, and `lib.rs` with a crate doc, the
  `deny` block copied from `h3dataset/src/lib.rs`, and the re-exports.

- [ ] **Step 4: Run** `cargo test -p h3calc`, `cargo clippy --all-targets -- -D warnings` and
  `cargo fmt --all --check`. Expected: PASS. If a golden case fails, the port differs from the
  C++: compare the order of operations. Never change the golden file to match.

- [ ] **Step 5: Commit**

```bash
git add crates/h3calc
git commit -m "Port the handicap calculation from homm3webtools to Rust" -- Cargo.toml Cargo.lock crates/h3calc
```

### Task 3: The WebAssembly function

**Files:**
- Modify: `crates/h3wasm/Cargo.toml`, `crates/h3wasm/src/lib.rs`
- Test: `crates/h3wasm/tests/web.rs`

**Interfaces:**
- Consumes: `h3calc::{calculate, HandicapInput, HandicapResult}` (Task 2).
- Produces: `#[wasm_bindgen(js_name = handicap, unchecked_return_type = "HandicapResult")] pub
  fn handicap(#[wasm_bindgen(unchecked_param_type = "HandicapInput")] input: JsValue) ->
  Result<JsValue, JsValue>`. The input is read with `serde_wasm_bindgen::from_value`, and the
  result is written with the existing `to_js`. Bad input or a `HandicapError` throws a
  JavaScript `Error` with the error's message. In TypeScript: `handicap(input: HandicapInput):
  HandicapResult`, with the types generated by tsify.

`h3wasm` depends on `h3calc` with the `typescript` feature. Update the crate doc of
`crates/h3wasm/src/lib.rs` to mention the calculators.

- [ ] **Step 1: Write the failing tests** in `crates/h3wasm/tests/web.rs`:
  - `handicap` with `{ difficulty: "expert", handicaps: [6, 2, 10] }` (built with `js_sys`)
    returns a plain object whose `players[0].resources.gold` is 6999, and `transfers[0]` is
    `{ from: 0, to: 1, amounts: { gold: 1, normal: 1, magic: 1 } }`.
  - `{ difficulty: "expert", handicaps: [0] }` throws an `Error` whose message is "A game has 2 to
    8 players, not 1.".
  - `{ difficulty: "hardest", handicaps: [0, 0] }` throws.

- [ ] **Step 2: Run** the WebAssembly tests (`CLAUDE.md`). Expected: FAIL, no `handicap`.

- [ ] **Step 3: Implement** it.

- [ ] **Step 4: Run** the WebAssembly tests, `cargo clippy -p h3wasm --target
  wasm32-unknown-unknown --all-targets -- -D warnings`, and `npm test` in `web` (its types test
  reads the regenerated `h3wasm.d.ts`). Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git commit -m "Expose the handicap calculation to the page" -- crates/h3wasm Cargo.lock
```

### Task 4: Calculator addresses, inputs and their storage

**Files:**
- Create: `web/src/lib/handicap.ts`
- Modify: `web/src/lib/router.svelte.ts`, `web/src/lib/storage.ts`
- Test: `web/tests/unit/handicap.test.ts`, `web/tests/unit/route.test.ts`

**Interfaces:**
- Consumes: `handicap(input: HandicapInput): HandicapResult` and its types from
  `./wasm/pkg/h3wasm` (Task 3).
- Produces:
  - In `router.svelte.ts`: `Route = { page: "saves"; stat?: string } | { page: "calculators";
    calculator?: string }`. `parseRoute("#/calculators/handicap")` gives `{ page: "calculators",
    calculator: "handicap" }`, and `routeHash` gives it back.
  - In `handicap.ts`:
    - `export const COLOURS = ["Red", "Blue", "Tan", "Green", "Orange", "Purple", "Teal", "Pink"] as const;`
    - `export const DIFFICULTIES: readonly { value: Difficulty; label: string }[]`.
    - `export interface HandicapPlayer { name: string; handicap: number }`, with the handicap in
      tenths, 0 to 10.
    - `export interface HandicapInputs { difficulty: Difficulty; count: number; players:
      HandicapPlayer[] }`, always eight players, of which the first `count` play.
    - `export const DEFAULT_HANDICAP_INPUTS: HandicapInputs`: Expert, 3, "Player 1"… with 0.
    - `export function cleanHandicapInputs(value: unknown): HandicapInputs`
    - `export function randomiseTurnOrder(inputs: HandicapInputs, random: () => number =
      Math.random): HandicapInputs`, a Fisher–Yates shuffle of the first `count` players,
      keeping each name and handicap together.
    - `export function transferText(transfer: Transfer, inputs: HandicapInputs): string`
    - `export function calculateHandicap(inputs: HandicapInputs): HandicapResult`, calling the
      WebAssembly `handicap` with the first `count` players' handicaps.
    - `export function loadCalculators(): Promise<void>`, which runs the module's `init()` once
      on the main thread. The parser's worker has its own copy.
  - In `storage.ts`: `HANDICAP_KEY = "h3thievesguild.handicap.v1"`,
    `rememberHandicapInputs(inputs): boolean` and `recallHandicapInputs(): HandicapInputs`, in
    the same style as the chart options.

- [ ] **Step 1: Write the failing tests**:
  - `route.test.ts`: the calculator address both ways. `#/calculators` has no calculator.
  - `handicap.test.ts`, with `initWasm()` from `./saves`:
    - `cleanHandicapInputs(undefined)` equals the defaults.
    - The stored-input cases in Review Focus 2 each fall back to their default. A name longer
      than 127 characters is cut to 127, as in the C++ text field.
    - Defaults with a count of 2: players 3–8 are still in the result.
    - `randomiseTurnOrder` with a fixed `random` keeps each name with its handicap, changes the
      order, and leaves players beyond `count` alone.
    - `transferText` of `{ from: 0, to: 1, amounts: { gold: 5320, normal: 11, magic: 12 } }` is
      "Transfer to Blue (Player 2): 5320 gold, 11 normal resource, 12 magic resource". With
      gold 0 it is "Transfer to Blue (Player 2): 11 normal resource, 12 magic resource".
    - `calculateHandicap` of Expert, three players, 6, 2, 10: Red's gold is 6999.
  - `storage.test.ts`: remembers and recalls the inputs, and copes without storage.

- [ ] **Step 2: Run** `npm test`. Expected: FAIL.

- [ ] **Step 3: Implement** them.

- [ ] **Step 4: Run** `npm test` and `npm run check`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add web/src/lib/handicap.ts web/tests/unit/handicap.test.ts
git commit -m "Give each calculator an address, and keep the handicap inputs" -- web/src/lib web/tests/unit
```

### Task 5: The pages, the sidebar and browser tests

**Files:**
- Create: `web/src/components/HandicapCalculator.svelte`, `web/tests/e2e/calculators.spec.ts`
- Modify: `web/src/components/CalculatorsPage.svelte`, `web/src/components/Sidebar.svelte`,
  `web/src/App.svelte`, `web/tests/e2e/saves.spec.ts`, `README.md`, `docs/features/README.md`

**Interfaces:**
- Consumes: everything from Task 4.

What the user sees:
- **Sidebar:** "Calculators" becomes a link to `#/calculators`, marked as the current page on
  any calculator address. The "Coming soon" badge is gone.
- **`#/calculators`:** heading "Calculators", and a list with one entry: a link "Handicap" to
  `#/calculators/handicap`, with one line saying what it does. An unknown calculator address
  shows this list.
- **`#/calculators/handicap`:** heading "Handicap", then:
  - Difficulty (a select or radio group), Number of players (2–8).
  - Per playing player, in turn order: the colour, a name text field and a handicap select of
    0.0 to 1.0 in steps of 0.1.
  - "Randomise turn order" and "Reset" buttons.
  - Results, updated on every change. Per player: "<name> (<colour>)", "Day 1 marketplace:
    Yes/No", "Starting resources" with the three amounts, and the player's transfer lines.
  - The credit line.
  - Inputs are remembered on every change. The layout is one column when the page is narrow.
- Use `data-testid`s: `difficulty`, `player-count`, `player-name-<i>`, `player-handicap-<i>`,
  `randomise`, `reset`, `result-<i>`, `transfer-<i>-<j>`.

- [ ] **Step 1: Write the failing browser tests** in `web/tests/e2e/calculators.spec.ts`:
  - The sidebar link opens `#/calculators`, which lists Handicap. Clicking it opens
    `#/calculators/handicap`.
  - Defaults: Expert, 3 players, every marketplace "No", no transfer lines.
  - Set handicaps 0.6, 0.2 and 1.0: `result-0` contains "6999 gold". The transfer lines include
    one from Red to Blue of "1 gold, 1 normal resource, 1 magic resource", and Tan's transfers.
  - Reload: the inputs are still there. Reset: back to the defaults.
  - A name `<b>{x}</b>` shows literally in the results.
  - Randomise keeps the three name-and-handicap pairs.

  In `saves.spec.ts`, the first test no longer expects "Coming soon" or `aria-disabled`. The
  Calculators entry is a link.

- [ ] **Step 2: Run** `npm run test:e2e`. Expected: FAIL.

- [ ] **Step 3: Implement** the pages and the sidebar. `App.svelte` passes the route's
  `calculator` to `CalculatorsPage`. The calculator page awaits `loadCalculators()` before its
  first calculation, and shows nothing (not an error) while it loads.

- [ ] **Step 4: Run** the whole suite (`CLAUDE.md`). Expected: all pass in all three browsers.

- [ ] **Step 5: Docs.** In `README.md`'s Layout table, add `crates/h3calc` ("Calculators' rules,
  starting with handicap"). In `docs/features/README.md`, mark Calculators item 1 (Handicap) as
  built, and add under Done: "Calculators section, with the Handicap calculator (an exact port of
  homm3webtools)."

- [ ] **Step 6: Commit**

```bash
git add web/src/components/HandicapCalculator.svelte web/tests/e2e/calculators.spec.ts
git commit -m "Add the Handicap calculator page and open the Calculators section" -- web README.md docs/features/README.md
```
