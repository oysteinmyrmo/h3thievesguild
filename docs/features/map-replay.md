# Map and replay

**Why:** the ultimate view of a game: the map itself, and what happened on it, day by day.

**Behaviour:** render the whole map, with towns, mines and heroes where they were on each day.
Replay the game step by step: each hero's movement in a turn, in order. Battles cannot be
replayed, only shown as having happened (see [Battles](../superpowers/specs/2026-12-17-battles-design.md)).

**Data:** the saves hold the movement of the turn before, so it can be replayed step by step
(to be confirmed in the save format). Rendering the map needs the terrain and map objects,
which the parser does not read yet (see [Income charts](../superpowers/specs/2026-12-18-income-charts-design.md), which reads the mines).

**Who fought whom:** the replay is the only way to know which battles happened, between whom,
with which armies, and what each side lost, against neutral creatures too. The charts' loss
lines (see [Battles](../superpowers/specs/2026-12-17-battles-design.md)) only show that a player lost a lot on a day, not why: a
player can wipe out another's army without a fight of their own, such as with Armageddon. Once
the replay is read, real battles can be found from it and shown instead of, or next to, the
loss lines.

**Open:** needs more specification and discussion. To be built last.

- Where the movement is in the save, and what it holds: the path, the order of moves between
  heroes and players.
- Terrain, roads, rivers and object graphics, and whether we may use them.
- Whether it shows only what a chosen player could see (the fog of war is already read).
- Performance of rendering a large map in the browser.
