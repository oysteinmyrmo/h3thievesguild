# Thieves' Guild

Charts and tools for Heroes of Might and Magic III: Horn of the Abyss (HotA 1.7 and 1.8) games.
Rust parses save files, builds per-day data sets, and runs as WebAssembly in a Svelte site.

## Layout

| Path | What |
| --- | --- |
| `crates/h3save` | Save file parser. `docs/save-format.md` documents the format. |
| `crates/h3dataset` | Turns a game's saves into per-day series (`Dataset`) for the charts. Statistics are in `src/stats.rs`. |
| `crates/h3calc` | Calculators' rules, starting with handicap. No save files involved. |
| `crates/h3wasm` | WebAssembly bindings. TypeScript types are generated from the Rust types (tsify). |
| `web/` | Svelte 5, TypeScript and ECharts site. `src/lib` has logic, `src/components` has views. |
| `test_data/` | Real saves, one folder per scenario, each with an `info.txt` saying what is in them. |
| `docs/features/README.md` | Planned features in build order, and what is done. |
| `docs/superpowers/specs/` | Refined design of each feature. |
| `docs/superpowers/plans/` | Implementation plans, one per feature. |

## Rules

- **Logic in Rust, thin frontend.** Data and game rules live in Rust and reach the page through
  WebAssembly. The frontend combines, formats and draws. If a rule could be tested in Rust, put it
  there.
- **HotA values.** Use Horn of the Abyss numbers unless a spec says otherwise.
- **Narrow screens.** Phone layout is a later feature, but every view should wrap or scroll and
  avoid fixed widths.
- **No panics on user input.** `h3save`, `h3dataset`, `h3calc` and `h3wasm` deny indexing, unwrapping and
  unchecked arithmetic outside tests (see each `lib.rs`). Keep it that way in new crates too.
- **Pictures** come from the Heroes 3 wiki and are not ours. Every picture folder under
  `web/public/assets` has a `SOURCE.md` saying where each picture came from and that it is used
  pending permission (see `web/public/assets/creatures/SOURCE.md`).
- **Spec first.** A feature is built from its spec in `docs/superpowers/specs` and its plan in
  `docs/superpowers/plans`. If the code needs to differ from the spec, stop and ask rather than
  changing the spec on your own.

## Tests

Test first: write the failing test, see it fail, make it pass. Every commit passes all of these:

```sh
cargo test                                   # Rust, from the repository root
cargo clippy --all-targets -- -D warnings    # CI fails on any warning
cargo fmt --all --check
CARGO_TARGET_WASM32_UNKNOWN_UNKNOWN_RUNNER=wasm-bindgen-test-runner \
    cargo test -p h3wasm --target wasm32-unknown-unknown
cd web
npm run check                                # svelte-check, fails on warnings
npm test                                     # Vitest unit tests, with the real parser
npm run test:e2e                             # Playwright in Chromium, Firefox and WebKit
```

`npm test`, `npm run check` and `npm run test:e2e` rebuild the WebAssembly module first. A new
worktree needs `npm ci` in `web` once. The browser tests serve the site on port 4173 and reuse a
server already there, so a worktree working alongside others sets its own port:
`E2E_PORT=4174 npm run test:e2e`.

## Branches and worktrees

- One branch per feature, from main: `git switch -c <feature> --no-track origin/main`.
- Parallel work goes in its own worktree, `C:\src\h3tg-<feature>`.
- A feature is done only when it is merged into main and main is pushed. Then delete its branch
  (locally and on origin) and its worktree, move its line to "Done" in
  `docs/features/README.md`, and delete its spec's entry from "Planned".
- Commit by path (`git commit -- <paths>`), never with unrelated changes staged.
- Do not push, merge into main, force-push or skip hooks unless told to.

## Style

- Comments and docs: plain, short sentences that say why. British spelling in prose
  ("colour"), the code's own names in code (`color`).
- Commit messages: one line saying what changed and why, in the imperative or as a plain
  statement ("Read the Sleepkeeper, a HotA relic"). A body only when it helps.
- Names the user sees follow the game: "Vanquished", "Hero army strength", "Kingdom army
  strength".
