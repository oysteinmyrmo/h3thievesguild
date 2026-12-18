# Mage guilds and spell research

Replaces `docs/features/mage-guild.md`.

## Why

Which spells each town's mage guild offered, and when, explains much of how a game went. In
HotA a town can also research spells: replace a spell in the guild with another of the same
level. Each town's guild is set when the game is created, and research goes through the
remaining spells in an order that is also fixed from the start: someone hoping for Implosion at
level 5 gets it last if it is last in that order. Seeing what each guild held at the start, how
it grew, what was researched, and what research would still bring, shows each player's magic
over the game.

Three parts, built in order: reading the guilds from the save, a view of them, and the research
order (if the experiment in part 3 finds it).

## Game rules

From the wiki pages [Mage Guild](https://heroes.thelazy.net/index.php/Mage_Guild) and
[Spell research](https://heroes.thelazy.net/index.php/Spell_research):

- Guild levels 1 to 5 teach 5, 4, 3, 2 and 1 spells. Stronghold and Fortress stop at level 3;
  Castle, Cove and Bulwark at level 4; the other towns at level 5.
- Tower's Library adds one spell to each level. Conflux's Aurora Borealis teaches every spell
  not banned on the map.
- The spells are random, weighted by town type. A map can ban spells, so a slot can stay empty.
- Research replaces the spell in one slot. It costs 1000 gold and 2 × the spell level of
  mercury, sulfur, crystal and gems. It offers a choice of two new spells, or one at level 5.
  It can be done once per day per town.
- The same slot can be researched again until the research is finalized. Heroes cannot learn the
  spell until then, and finalizing makes the slot permanent. Only one slot can be under research
  at a time.
- A spell that has been in the guild or been offered is not offered again until every other
  possible spell has been. Town Portal and Dimension Door are guaranteed on the third research.
- Research can be turned off for a map in the editor.

## What the save holds

Found by comparing the 67 saves of `test_data/long_game` (HotA 1.7.3) day by day, and checked
against the 1.8 saves in `towns`, `factory` and `bulwark`. Offsets are from the end of the town's
name, in the part of the town record the parser does not read yet. They are to be confirmed with
the new test saves below, and then moved to `docs/save-format.md`.

| Offset | Type | Field |
|---|---|---|
| 84 | u8 × 5 | Spells shown per guild level: 0 until the level is built, then all of them, such as `5 4 3 2 0` for a Castle with guild level 4 |
| 89 | 3 × u64? | Probably the buildings built and allowed; the bits change on the days something is built |
| 113 | u32 × 5 × 6 | The guild's spells, 6 slots per level, in the order the guild shows them |
| 320 | 9 bytes | One bit per spell ID: the spells that have been in the guild or offered by research |
| 329 | u32 × 5 × 6 | State of each slot: 1 open to research, 2 research not finalized, 0 finalized or no spell |
| 457 | u32 | Changes on each research and only then; most likely the town's research random seed |
| 469 | u8 | 1 on a day the town researched |
| 470 | u32 | The original spell of the slot under research, `0xFFFFFFFF` when none is |

What this tells us:

- **Every level is filled at the start of the game**, built or not, up to the town's highest
  level. So the first save shows the whole guild the town would have without research.
- Slots past a level's count hold leftover bytes. Spell 0 is Summon Boat, a real spell, so an
  empty slot is told by the count, not by the value.
- The save holds only the guild as it is now. What was researched, and in what order, comes from
  comparing one day's save with the next.
- The spells research can still offer are those of the level that the town type allows and that
  are not yet in the bit set. Their order is not in the save: it depends on the seed and on how
  HotA draws, which is not known.

What `long_game` shows:

- Backwater (Fortress), level 3: on 2-2-3 slot 2 Earthquake → Fireball, finalized at once; on
  2-2-4 slot 1 Forgetfulness → Anti-Magic, finalized; on 2-2-5 slot 3 Teleport → Force Field,
  not finalized; slot 3 again on 2-3-1, Force Field → Mirth; and on 2-3-6, Mirth → Hypnotize,
  then finalized.
- Scar (Dungeon), level 3: on 2-1-1 slot 1 Land Mine → Hypnotize, never finalized.

### Checked since (2026-12-18)

Backwater's level 3 in `long_game`, read with a throwaway script: the slots past the level's
count hold the same junk (such as `0x196400`) on every day and do not change on research, so
they are not a queue of spells to come. Research in the saves:

```
2-2-3  Earthquake    → Fireball     finalized
2-2-4  Forgetfulness → Anti-Magic   finalized
2-2-5  Teleport      → Force Field  not finalized
2-3-1  Force Field   → Mirth
2-3-6  Mirth         → Hypnotize    finalized
```

## Shared with Income

The field at offset 89, probably the buildings built and allowed, is what the Income charts need
for halls, Resource Silo and Grail (`2026-12-18-income-charts-design.md`, step 1). Whichever
feature is built first reads the buildings for both.

## Part 1: read the guilds

`Town::mage_guild` gives, per level, the spells in slot order and how many are shown, each
slot's state, the original spell of a slot under research, and whether the town researched that
day. The offsets above are confirmed with the test saves below and moved to
`docs/save-format.md`.

**Tests:** the guilds of the towns in `long_game` against what was seen in game; the research
in Backwater and Scar day by day; the test saves below; the robustness tests.

**Built so far** (the `mage-guild` branch, merged into main on 2026-12-18): `Town::mage_guild`
(`crates/h3save/src/town/mage_guild.rs`), the confirmed offsets in `docs/save-format.md`, and
the tests in `crates/h3save/tests/mage_guild.rs`: `long_game`'s guilds and levels built, the
research in Backwater and Scar day by day, guilds kept when a town changes owner, Factory and
Bulwark guilds, and every guild in the test data holding together. **Left:** the new test saves
below, and checking the reading against them.

## Part 2: a view of the guilds

**What the user sees:** a new entry, **Mage guilds**, in a new **Magic** category, built like
Army composition (`2026-12-17-army-composition-design.md`): not a chart, a day stepper with
Previous and Next starting on the last day, players side by side in legend order.

- Under each player, their towns, each with its guild level by level: the spells shown, and
  those of levels not yet built, greyed out.
- A researched slot shows its history, such as "Teleport → Force Field (2-2-5) → Mirth (2-3-1)
  → Hypnotize (2-3-6), finalized"; a slot under research is marked as not finalized.
- A town that changes owner moves to its new owner's column from that day.
- Stepping through the days shows levels built and spells researched.

**Data (Rust):** the data set gets a series per town: owner, type, name, and the guild on each
day. Research events (day, town, level, slot, old and new spell, finalized) are worked out in
the data set builder from one day to the next.

**Tests:** the series and research events for `long_game`; a browser test of stepping through
the days.

## Part 3: the research order

**What the user sees:** in the guild view, for each level of each town, the spells research
will still bring, in order, the ones already offered struck out. A player can see that
Implosion comes fifth at a town's level 5. Shown for every level the town type has, built or
not.

**The experiment first**, a throwaway, to find where the order comes from:

1. **From the seed.** The number at offset 457 changes on each research and only then. The
   original game draws with a standard generator (Microsoft C's `rand`: seed × 214013 +
   2531011). Run it from the seed before each research in `long_game` and see whether
   Fireball, Anti-Magic, Force Field, Mirth and Hypnotize come out for Backwater (and
   Hypnotize for Scar), given the spells each level may hold.
2. **A stored list.** Search the town record (and the rest of the save) for the order of offers
   recorded in the `mage_guild_research` test save below.

If either works, the rule goes in Rust with tests against the test saves. If neither does, part
3 is dropped and parts 1 and 2 stand; the finding is written into `docs/save-format.md`.

**Rules to honour** (wiki): research offers two spells, one at level 5; Town Portal and Dimension Door are guaranteed on the third
research; spells already in the guild or offered are not offered again until every other has
been; Tower's Library and Conflux's Aurora Borealis change what a level holds.

## Test saves

HotA 1.8, small maps, a save every day, and an `info.txt` saying what was done on which day.

### `mage_guild`

- A Tower with and without the Library, to see the sixth slot.
- A Conflux with Aurora Borealis.
- A research left unfinalized, researched again, and finalized on a later day.
- A map with spells banned, to see how an empty slot is stored.
- A research by the first player and one by a later player on the same day, to see whether a
  day's save holds that day's research or the day before's for players after the first.
- A town that changes owner.
- A map with research turned off.
- `info.txt`: every town's guild as seen in game on day 1, level by level.

### `mage_guild_research`

- One town (Castle or Tower), guild built to level 5, plenty of resources.
- Research the same level several times in a row, on several levels, at least three times on
  one (to see Town Portal or Dimension Door come up), and at level 5.
- **A save before every research**, and in `info.txt` the spells offered each time, in the order
  shown, and which was taken.
- A second town of the same type in the same game, researched the same way, to see whether the
  order is per town.

## Calls I made (check these)

- A new Magic category for the view, rather than putting it under Kingdom: spells known and
  other magic views can join it later.
- Levels not yet built are always shown, greyed out: they tell what the guild will teach.
- The research order is shown only for levels and towns in the view, not as a chart.

## Non-goals

- Charts from the guilds, such as the number of researches or different spells per player: a
  later feature, with the spells heroes know.
- Research odds by town type: calculator 6 (`2026-12-17-calculators-design.md`).
