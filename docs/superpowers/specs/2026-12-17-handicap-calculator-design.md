# Handicap calculator

The first calculator of the Calculators section (`2026-12-17-calculators-design.md`).

## Why

Before every game, the group works out each player's starting resources from their handicap,
with the Handicap tool in homm3webtools (https://github.com/stephensheehy/homm3webtools, a local
copy in `C:\src\homm3webtools`, the rules in `handicap.cpp`). Moving it into Thieves' Guild puts
it next to the charts and makes it easy to change. The group is used to its numbers, so the port
first gives the same numbers, and only then are its issues fixed.

## What the user sees

At `#/calculators/handicap`:

- **Inputs:**
  - Difficulty: Easy, Normal, Hard, Expert (default) or Impossible.
  - Number of players, 2 to 8 (default 3).
  - For each player, in turn order, the slot colour (Red, Blue, Tan, Green, Orange, Purple, Teal,
    Pink), and:
    - Name (default "Player 1"…).
    - Handicap, 0.0 to 1.0 in steps of 0.1 (default 0.0).
    - In-game handicap: "No handicap" (default), "Mild handicap" or "Severe handicap", named as
      in the game's setup screen and on the Heroes 3 wiki
      (https://heroes.thelazy.net/index.php/Handicap).
  - "Randomise turn order".
- **Results**, per player, updated as the inputs change:
  - Day 1 marketplace: Yes if the player's handicap is above 0 (the in-game handicap does not
    count).
  - Starting resources: gold, normal resource (wood and ore together) and magic resource
    (mercury, sulfur, crystal and gems together).
  - Transfers: "Transfer to Blue (Player 2): 5320 gold, 11 normal resource, 12 magic resource",
    one line per player who receives something.
- A credit line: "Based on the Handicap tool in homm3webtools by Stephen Sheehy."

Inputs are remembered between visits, as for every calculator.

## The rules (as in `handicap.cpp`)

- Per difficulty, start gold 30000, 20000, 15000, 10000, 0; normal resource 30, 20, 15, 10, 0;
  magic resource 15, 10, 7, 4, 0.
- In-game handicap factor: No handicap 1, Mild handicap 0.85, Severe handicap 0.7 (15% and 30%
  off; the C++ computes `1 − step × 0.15` in `double` and stores it as `float`). The wiki says
  the game also cuts income by the same amount; only starting resources matter here.
- Player's start: gold = start gold × factor − 3000 (a hero, 2500, and the marketplace, 500);
  normal = ⌊start normal × factor⌋ × 2 − 5 (wood for the marketplace); magic = ⌊start magic ×
  factor⌋ × 4. Rounding down a single resource matches the game, which rounds fractional
  resources down. At Expert: No handicap 7000, 15, 16; Mild 5500, 11, 12; Severe 4000, 9, 8.
- Each player has their own start, so pools and transfers use each player's own start.
- Pool per resource: Σ start × handicap.
- Each player: advantage = (1 − handicap) + (sum of the other players' handicaps) / (n − 1),
  normalised by / n; result = start × (1 − handicap) + normalised advantage × pool, rounded
  down.
- The rounded-off fractions are added up and handed out one unit at a time from the last
  player in turn order backwards, while more than 0.99 is left.
- Transfers: for each player in turn order with more at the start than in the result, give to
  each other player in turn order who has less, as much as either allows.
- Randomise turn order shuffles names and handicaps among the slots. It leaves the in-game
  handicaps with the slots; this port moves them with the players instead (fix 4 below).

## Two phases

1. **Exact port.** The same numbers as the C++ tool for every input, in-game handicap included,
   with its rounding. The first release left the in-game handicap out; it was added on
   2026-12-21 at the user's request.
2. **Fixes**, decided with the user on 2026-12-21, after the in-game handicap matches the C++:
   - **1-unit transfers from float error.** Three players at Expert with handicaps Red 0.6,
     Blue 0.2, Tan 1.0: Red ends with 6999 gold, 14 normal, 15 magic from 7000, 15, 16, so Red
     is told to send Blue 1 gold, 1 normal and 1 magic, beside Tan's real transfer. Red's exact
     share is exactly 7000, 15 and 16; the C++'s 32-bit floats make it 6999.99…, and rounding
     down makes that a whole unit.
   - The 0.99 cut-off for handing out remainders, which can lose a unit to float error.
     Found in phase 1, checked against the C++ on 480,465 setups: Easy loses 1 gold in 1745
     of them and Normal in 24; Hard and Expert never.
   - **Impossible loses units in almost every setup with handicaps** (found in phase 1). Every
     start is 0 or below (gold -3000, normal -5), so the `fmod` remainders are negative, never
     pass 0.99, and nothing is handed back: each player can lose up to one unit per resource
     (8 players: up to 6 gold and 7 normal resource). Also at Impossible, a player with
     handicap 0 can be told to send gold (Red sends Tan 945 gold with handicaps 0.0, 0.2, 0.5).
   - **Randomise turn order leaves the in-game handicap behind** (found on 2026-12-21): a
     player can end up with someone else's in-game handicap.

   **The fixes, as decided** (done on 2026-12-21):

   - **Exact sums** (fixes the first two). Handicaps are tenths and starts are whole numbers,
     so every share is an exact fraction: the calculation uses whole numbers, not floats. Each
     share is rounded down; the leftover units are then an exact whole number below the
     number of players, and all of them are handed out, one each, from the last player in turn
     order backwards, as the C++ does. Easy to Expert stay within 1 unit per player and
     resource of the C++.
   - **A start below 0 counts as 0** (fixes Impossible). Nobody can share what they do not
     have: at Impossible every player shows 0 of everything and there are no transfers. The
     page says "Everyone starts with nothing at Impossible, so nothing is shared."
   - **The in-game handicap moves with the player** when the turn order is randomised, with
     their name and handicap.

## Approaches

There is one sensible way: the rules in Rust, tested against values from the C++ code, behind
a WebAssembly function; a Svelte page for the inputs and results. Porting the C++ to WebAssembly
as it is would bring Dear ImGui and Emscripten into the build for 350 lines of rules, and keep
the rules out of the project's Rust tests.

## How it is built (decided)

- **Rust:** a new crate, `crates/h3calc`, for the calculators' rules, starting with
  `handicap`: input (difficulty, players with handicap) → per player the
  resources and marketplace flag, and the transfers. The C++ uses 32-bit floats; the port uses
  `f32` in the same order of operations, so phase 1 matches it exactly. Phase 2 replaces the
  floats with whole-number sums; the golden values stay as the record of what the C++ gives.
- **WebAssembly:** `h3wasm` exposes it.
- **Frontend:** the page, the inputs, remembering them, and the random shuffle (randomness is
  input, not a rule).

## Calls I made (check these)

- New crate `h3calc` rather than putting calculators in `h3dataset`, which is about saves.
- Inputs remembered in the browser; a "Reset" button sets the defaults back.
- The page is one column on narrow screens: the players' inputs, then the results.

## Tests

- **Golden values from the C++:** a test harness that runs `calculateResourceAmounts` from
  `handicap.cpp` natively (without ImGui) produces results for a set of setups: every
  difficulty; 2, 3, 4 and 8 players; handicaps of 0, all equal, all different, 1.0; and the
  1-unit case above; and in-game handicaps at every difficulty, alone and mixed with handicaps.
  The Rust tests check the port against them. The harness is a throwaway; only its numbers are
  committed. After phase 2, the tests check that Easy to Expert stay within 1 unit of them.
- Property tests in Rust: the results add up to the starts per resource (any setup where the
  0.99 cut-off loses a unit is pinned as a known phase-2 issue instead); nobody both sends and
  receives the same resource; with all handicaps 0 there are no transfers. After phase 2 the
  results always add up, with no pinned exceptions, over random setups with in-game handicaps.
- Web unit test: randomising keeps each player's name, handicap and in-game handicap together.
- Browser test: setting a handicap shows the transfers.

## Non-goals

- Splitting normal and magic resource into the single resources.
- Any change to the numbers in phase 1.
- The in-game handicap's cut to income: the calculator is about the start of the game.
