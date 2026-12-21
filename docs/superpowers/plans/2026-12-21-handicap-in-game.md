# Handicap: in-game handicap and fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the in-game handicap (No, Mild, Severe handicap) to the Handicap calculator exactly as the C++ tool does, then fix the calculator's four known edge cases.

**Architecture:** Part A (Tasks 1–3) extends the `f32` port in `crates/h3calc/src/handicap.rs` so it still matches the C++ exactly, checked against new golden values from a throwaway MSVC harness. Part B (Tasks 4–5) replaces the floats with whole-number sums and clamps starts at 0. The page in `web/` gains one dropdown per player and a note at Impossible.

**Tech Stack:** Rust (`h3calc`, `h3wasm` with tsify), Svelte 5, TypeScript, Vitest, Playwright; MSVC for the throwaway harness.

**Spec:** `docs/superpowers/specs/2026-12-17-handicap-calculator-design.md` (read it whole: "The rules", "Two phases" and "The fixes, as decided").

## Global Constraints

- Worktree `C:\src\h3tg-handicap-in-game`, branch `handicap-in-game`. Run `npm ci` in `web` once. Browser tests with `E2E_PORT=4174`.
- Every commit passes every check in `CLAUDE.md` ("Tests"). Commit by path. End each commit message with:
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` and
  `Claude-Session: https://claude.ai/code/session_015yHnrxpnQRgtPXVcELCMGH`.
- Do not merge, push or touch `main`.
- Names the user sees: "In-game handicap" (column and labels), options "No handicap", "Mild handicap", "Severe handicap".
- Factors: No handicap 1, Mild 0.85, Severe 0.7.
- No panics on user input: no indexing, unwrapping or unchecked arithmetic outside tests in `h3calc` and `h3wasm`.
- Part B changes numbers only as the spec's fixes say; Easy to Expert stay within 1 unit per player and resource of the C++.

## Review Focus

1. **Saved inputs from before this change** (no `inGameHandicap`) load with "No handicap" for every player, and the page works. Test in Task 3.
2. **Different-length lists** (`handicaps` and `inGameHandicaps`) from JavaScript give an error with a message, not a panic. Test in Task 2.
3. **Severe handicap at every difficulty** rounds normal and magic down per resource before doubling or quadrupling (Hard normal: ⌊15 × 0.7⌋ = 10, so 15). Golden cases in Task 1, unit test in Task 4.
4. **Impossible with in-game handicaps** still gives zeros and no transfers after Part B. Test in Task 5.
5. **Narrow screens:** the extra dropdown wraps instead of widening the page at 360 px. Browser test in Task 3.

---

### Task 1: Golden values with in-game handicaps

**Files:**
- Modify: `crates/h3calc/tests/golden/handicap.json`
- The harness lives outside the repository, in `%TEMP%\handicap-harness-ingame`, and is not committed.

The harness is `harness.cpp`, built as in Task 1 of `docs/superpowers/plans/2026-12-19-handicap-calculator.md` (same verbatim copy of `calculateResourceAmounts` and its globals from `C:\src\homm3webtools\handicap.cpp`, same JSON printing, `cl /nologo /EHsc /O2 /fp:precise harness.cpp`, never `/fp:fast` or `/fp:contract`), but each case also sets `inGameHandicaps[i]`.

Every case gains `"inGame": [...]` (steps 0, 1, 2 per player, in turn order) after `"handicaps"`. The 36 existing cases keep their IDs and have `inGame` all 0. New cases, at every difficulty (20 cases, IDs like `expert-ingame-mixed`):

| Setup ID | Handicaps | In-game |
| --- | --- | --- |
| `ingame-only` | 0, 0, 0 | 2, 0, 1 |
| `ingame-mixed` | 0, 2, 5 | 0, 1, 2 |
| `ingame-full` | 10, 0, 4 | 1, 2, 0 |
| `ingame-eight` | 0, 1, 2, 3, 4, 5, 6, 7 | 0, 1, 2, 0, 1, 2, 0, 1 |

- [ ] **Step 1: Write and build the harness**, run it, and write its output to `crates/h3calc/tests/golden/handicap.json`.
- [ ] **Step 2: Check the old cases are unchanged:** apart from the added `"inGame"` fields, the 36 old cases are identical to the committed file. If not, stop and report.
- [ ] **Step 3: Check two by hand:** `expert-ingame-only` has no transfers and players 4000/9/8, 7000/15/16, 5500/11/12 (Red, Blue, Tan). If the C++ says otherwise, keep the C++ numbers and report it.
- [ ] **Step 4: Run `cargo test -p h3calc`.** Expected: FAIL in `matches_the_cpp_tool_for_every_golden_case` on the case count (56, not 36) or on the new cases. Do not commit a failing test; commit the JSON with Task 2.

### Task 2: In-game handicap in Rust and WebAssembly (exact port)

**Files:**
- Modify: `crates/h3calc/src/handicap.rs`, `crates/h3calc/src/lib.rs` (export), `crates/h3calc/tests/handicap.rs`
- Modify: `crates/h3wasm/src/lib.rs` (doc example), `crates/h3wasm/tests/web.rs`

**Interfaces:**
- Produces, in `h3calc`:
  - `pub enum InGameHandicap { None, Mild, Severe }`, serde `rename_all = "camelCase"` (`"none"`, `"mild"`, `"severe"`), tsify like `Difficulty`, `Default` = `None`.
  - `HandicapInput { difficulty, handicaps: Vec<u8>, in_game_handicaps: Vec<InGameHandicap> }` (serde `inGameHandicaps`), one per player, required.
  - `HandicapError::InGameHandicapCount { handicaps: usize, in_game: usize }`, message: "Each player needs one in-game handicap: 3 handicaps but 2 in-game handicaps."
- TypeScript gets `InGameHandicap` and the new `HandicapInput` field from tsify.

- [ ] **Step 1: Write the failing tests.** In `tests/handicap.rs`: the golden test reads `inGame` (0 → `None`, 1 → `Mild`, 2 → `Severe`) and asserts `golden.cases.len() == 56`; `run` takes in-game handicaps (existing callers pass all `None`); `different_lengths_are_an_error` asserts `Err(HandicapError::InGameHandicapCount { handicaps: 3, in_game: 2 })`. In `h3wasm/tests/web.rs`: `handicap_input` sets `inGameHandicaps` (all `"none"`), and a new test that a `"severe"` player at Expert with no handicaps gets gold 4000.
- [ ] **Step 2: Run** `cargo test -p h3calc` — expected FAIL to compile (no `InGameHandicap`).
- [ ] **Step 3: Implement.** Per player, factor as the C++: `(1.0_f64 - f64::from(step) * 0.15) as f32` (step 0, 1, 2). Start gold `= (gold * factor) - 3000.0`; normal `= (normal * factor).floor() * 2.0 - 5.0`; magic `= (magic * factor).floor() * 4.0`, all in `f32` products, as `starts` does now. `shares` and `transfers` take `&[f32]` starts, one per player (pool `+= start_i * handicap_i`, base `start_i - start_i * handicap_i`, accumulated starts at each player's own start). Update the module doc comment: the in-game handicap is in.
- [ ] **Step 4: Run** `cargo test -p h3calc` and the WebAssembly tests — expected PASS, all 56 golden cases.
- [ ] **Step 5: Run every check, then commit** the JSON, Rust and tests: "Add the in-game handicap to the handicap calculation, matching the C++ tool".

### Task 3: In-game handicap on the page

**Files:**
- Modify: `web/src/lib/handicap.ts`, `web/src/components/HandicapCalculator.svelte`
- Test: `web/tests/unit/handicap.test.ts`, `web/tests/unit/storage.test.ts`, `web/tests/e2e/calculators.spec.ts`

**Interfaces:**
- Consumes: `InGameHandicap` and `HandicapInput.inGameHandicaps` from the WebAssembly types.
- Produces: `HandicapPlayer { name; handicap; inGameHandicap: InGameHandicap }`; `IN_GAME_HANDICAPS: readonly { value: InGameHandicap; label: string }[]` = none "No handicap", mild "Mild handicap", severe "Severe handicap"; defaults `"none"`.

- [ ] **Step 1: Write the failing tests.**
  - Unit: defaults have `inGameHandicap: "none"` for all eight; `cleanHandicapInputs` keeps `"mild"` and turns `"hard"`, `2` or a missing value into `"none"`; `randomiseTurnOrder` keeps name, handicap and in-game handicap together (it may pass at once, since players move whole; keep it as a guard); `calculateHandicap` with Red `"severe"` at Expert and no handicaps gives Red 4000 gold, 9 normal, 8 magic.
  - Storage: inputs stored before this change (players with only `name` and `handicap`) recall with `"none"`.
  - Browser: choosing "Severe handicap" for Red (`player-in-game-0`, label "Red in-game handicap") shows Red's starting resources 4000 gold, 9 normal resource, 8 magic resource; at 360 px wide the page has no horizontal scroll.
- [ ] **Step 2: Run** `npm test` and `E2E_PORT=4174 npm run test:e2e` — expected FAIL.
- [ ] **Step 3: Implement.** One `<select>` per player after the handicap, `data-testid="player-in-game-${i}"`, `aria-label="${colour} in-game handicap"`, under a column heading "In-game handicap"; `calculateHandicap` passes the playing players' `inGameHandicap`s. Wrap on narrow screens.
- [ ] **Step 4: Run** every check — expected PASS.
- [ ] **Step 5: Commit**: "Choose each player's in-game handicap in the Handicap calculator".

**Stop after Task 3 and report:** Part A is done and matches the C++.

### Task 4: Exact sums (fixes 1 and 2)

**Files:**
- Modify: `crates/h3calc/src/handicap.rs`, `crates/h3calc/tests/handicap.rs`
- Test: `web/tests/unit/handicap.test.ts`, `web/tests/e2e/calculators.spec.ts`

No interface changes.

- [ ] **Step 1: Write the failing tests** (replacing the ones that pin the C++'s errors):
  - `expert_one_unit_case_has_only_tans_transfer`: Expert, handicaps 6, 2, 10, no in-game: players (7000, 15, 16), (12320, 26, 28), (1680, 4, 4); transfers exactly `[Transfer { from: 2, to: 1, amounts: (5320, 11, 12) }]`. Replaces `red_sends_blue_one_of_each_from_rounding`.
  - `results_add_up`: over the sampled setups, now with random in-game handicaps per player, each resource's results add up to the sum of the players' starts. `KNOWN_SHORT` and its checks are deleted.
  - `severe_rounds_each_resource_down`: Hard, handicaps 0, 0, Severe for both: each player 7500 gold, 15 normal, 16 magic.
  - The golden test becomes `stays_within_one_unit_of_the_cpp_tool`: for every golden case except Impossible, each player's gold, normal and magic is within 1 of the C++. Transfers are not compared. If a case is off by more, stop and report.
  - Web unit test "matches the C++ tool, 1-unit transfer and all" and the browser test "handicaps give the C++ tool's results and transfers" expect the numbers above; rename them to say so.
- [ ] **Step 2: Run** — expected FAIL on the Expert case and the add-up test.
- [ ] **Step 3: Implement with `i64` and checked arithmetic, no floats.** Handicaps `t_i` in tenths, `T = Σ t`, `n` players.
  - Start per resource: `⌊base × (100 − 15 × step) / 100⌋` (gold needs no rounding; the division is exact), then gold − 3000, normal × 2 − 5, magic × 4. (Clamping comes in Task 5.)
  - `P = Σ s_j × t_j`. With `D = 100 × n × (n − 1)`, each player's share is
    `N_i / D` where `N_i = s_i × (10 − t_i) × 10 × n × (n − 1) + ((10 − t_i) × (n − 1) + T − t_i) × P`.
  - Round down with `div_euclid`. Leftover `= Σ s_i − Σ ⌊N_i / D⌋`, a whole number from 0 to n − 1: give 1 unit each from the last player backwards until none is left.
  - Transfers: the same order as now, on whole numbers.
  - A checked operation that fails returns an error rather than panicking; with 8 players and Easy starts the largest value is about 5 × 10⁸, so it never happens.
- [ ] **Step 4: Run** every check — expected PASS.
- [ ] **Step 5: Commit**: "Work out handicap shares exactly, so float error no longer moves or loses units".

### Task 5: Impossible, and the docs

**Files:**
- Modify: `crates/h3calc/src/handicap.rs`, `crates/h3calc/tests/handicap.rs`, `web/src/components/HandicapCalculator.svelte`, `web/tests/e2e/calculators.spec.ts`
- Modify: `docs/features/README.md`, `docs/superpowers/specs/2026-12-17-handicap-calculator-design.md` (mark "The fixes, as decided" as done on the date)

- [ ] **Step 1: Write the failing tests.**
  - `impossible_shares_nothing`: Impossible, handicaps 0, 2, 5 with in-game none, mild, severe: every player (0, 0, 0), no transfers. Replaces `impossible_starts_below_zero`.
  - Golden Impossible cases: every player (0, 0, 0) and no transfers.
  - Browser: at Impossible the page shows "Everyone starts with nothing at Impossible, so nothing is shared." and no transfer lines; at Expert the sentence is not there.
- [ ] **Step 2: Run** — expected FAIL.
- [ ] **Step 3: Implement.** A start below 0 counts as 0, per resource and player, before the shares. The sentence shows under the results when the difficulty is Impossible.
- [ ] **Step 4: Docs.** `docs/features/README.md`, Done: "Calculators section, with the Handicap calculator (a port of homm3webtools, with the in-game handicap and its rounding fixed)." The `handicap.rs` doc comment says the numbers are exact and how they differ from the C++.
- [ ] **Step 5: Run** every check — expected PASS. **Commit**: "Share nothing at Impossible, where every start is 0".
