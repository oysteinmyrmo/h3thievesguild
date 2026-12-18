# Battles

Replaces `docs/features/battles.md`.

## Why

Big battles decide a game. As in the charts at the end of an Age of Empires II game, marking
where they happened shows why the lines go as they do.

The saves cannot say who fought whom. A player can wipe out another's army without a fight of
their own, such as with Armageddon, and a loss may be to neutral creatures. So this feature marks
**days on which a player lost a large part of their army**, and says what every player lost that
day. It does not name a winner or guess an opponent. Knowing who fought whom needs the replay
(`docs/features/map-replay.md`), which can later replace or add to these marks.

## What the user sees

- **"Show battles"**, a checkbox under Display options, next to Chart and X-axis. Unticked at
  first, remembered with the other display options. Ticked, every chart shows the battle
  lines; unticked, none do. It does nothing on Army composition, which is not a chart.
- **One vertical line per marked day**, on every chart. The line is black and has the attack
  icon (below) at its top, so it does not look like the dashed, player-coloured elimination
  lines.
- **Hovering the line or icon** shows what every player lost that day, in the player's colour,
  with each creature's picture, as in the Best creature tooltip, and the creature value lost:

  ```
  Day 51
  Red lost 3 Angels, 3 Archangels, 13 Champions, … (114,000)
  Green lost 27 Lizard Warriors, 18 Mighty Gorgons, … (42,000)
  ```

  Every player who lost creatures that day is listed, not only the one whose loss crossed the
  threshold, so both sides of a fight show when there was one. Across a gap between saves the
  heading is "Between day 40 and day 43".
- **PNG export** includes the lines when they are shown.
- There is no list of battles elsewhere: the tooltips hold it.

## Approaches

1. **Rust finds the marked days (chosen).** The data set gets the list of marked days with each
   player's losses. Rust has the creature values and the Army composition counts; the rule is
   tested in Rust on `long_game`. The frontend only draws.
2. **Rust gives every player's losses every day; the frontend applies the threshold.** Would
   allow a "how big" slider later; a larger data set and the rule split across two languages.
   Not chosen.
3. **The frontend computes losses from the Army composition lists.** Those lists carry no
   values, so the frontend would need its own creature value table. Not chosen.

The project keeps as much as possible in Rust; the frontend draws what the data set gives.

## How it is built (decided)

- **Builds on Army composition** (`2026-12-17-army-composition-design.md`): each player's
  creature counts per type per day, over all heroes and town garrisons.
- **Losses, per player, from one save to the next:** each creature type with a lower count than
  in the previous save. An upgrade is not a loss: a drop of a creature matched by a rise of its
  upgrade (or the reverse) counts as neither, up to the matched number. Counting per type means
  recruits and weekly growth on the same day do not hide a loss, and a handover between heroes or
  a hero entering a garrison is no loss at all.
- **Creature value lost:** the AI value of the lost creatures, without the heroes' attack and
  defense.
- **A day is marked** when at least one player's creature value lost is at least half of their
  creature value in the previous save, *and* at least a tenth of the largest creature value of
  any player in the previous save. The first part keeps a rich player's skirmishes off the
  charts, the second a weak player's few Pikemen. The two fractions are constants, tuned on
  `long_game`.
- **A vanquished player's** last losses count as any others; the battle line and the
  elimination line may share a day.
- **Data set:** `Dataset.battles`, one entry per marked day: `day` (the save the loss shows in),
  `fromDay` (the save before it), and per player who lost anything: the player ID, the lost
  creatures as `{ name, icon, count }` sorted as in Army composition, and the creature value
  lost.
- **The upgrade table** (`h3save`): a plain list of `(base, upgrade)` pairs of `Creature`
  constants, every town's creatures with the HotA towns, for this feature and later ones. Most
  creatures have one upgrade; the Pirate has two, Corsair and Sea Dog, so it appears in two
  pairs. Tested: every pair's upgrade has a higher AI value than its base, no creature is the
  base of more than one pair except the Pirate, and every town creature is in a pair.
- **The attack icon:** `Attack_skill.png` from the Heroes 3 wiki
  (https://heroes.thelazy.net//images/6/6f/Attack_skill.png), stored as
  `web/public/assets/icons/attack.png` with a `SOURCE.md`, as for the creature pictures.
- **Frontend:** the checkbox, and drawing the lines, icons and tooltips from `Dataset.battles`.

## Calls I made (check these)

- "Black" in the dark theme: a black line disappears on a dark background, so the line is black
  in the light theme and white (the theme's text colour) in the dark theme. The icon is the same
  in both.
- The thresholds: half of the player's own creature value and a tenth of the largest, to be
  tuned.
- A loss across a gap of several days is marked on the later save's day.
- For the Pirate, a drop of Pirates is matched first by a rise of Corsairs, then of Sea Dogs.

## Left to the builder

- The tuned threshold constants, as long as the `long_game` tests below hold.
- How the icon sits on the line, and how tooltips on lines that share a day with an elimination
  line behave.

## Tests

- Rust unit tests of the loss rule: a plain loss; an upgrade (no loss); a partial upgrade plus a
  loss; Pirates upgraded to Sea Dogs (no loss); a handover between heroes; a hero going into a garrison; recruiting on the day of a
  loss.
- Rust, `long_game` (from `docs/features/battles.md` before this spec, where "day N" is the
  change from the save of day N to the next):
  - Marked: days 22 (Tan's Ayden gone with all of Tan's army), 39 (Purple's heroes gone,
    Purple out), 51 (Red's Cuthbert gone with 3 Angels, 3 Archangels, 13 Champions, 26
    Crusaders, 77 Marksmen, 18 Royal Griffins and 10 Zealots; Green's Rosic loses 27 Lizard
    Warriors, 18 Mighty Gorgons, 12 Wyvern Monarchs and 2 Dragon Flies), 53 (Red's Cuthbert gone
    again; Green's Rosic loses his whole army), and 58 (Red's last heroes gone).
  - Day 11 (four heroes lost to neutral creatures) may or may not be marked, depending on the
    tuning; the test states which.
  - Not marked: day 45 (Green's kingdom army strength drops 15% while creature value rises
    10%: a handover or garrison, not a loss).
  - Orange's loss of only a Hobgoblin and a Nomad on day 53 would not mark a day by itself; it
    is listed in day 53's tooltip, which Red and Green mark.
  - The losses listed on day 51 match the creatures above.
- Web unit test: the checkbox is remembered, and stored options without it load as unticked.
- Browser test: ticking "Show battles" draws the lines on a chart, and the tooltip names the
  losses.

## Non-goals

- Who fought whom, winners, opponents, battles against neutral creatures as such: these need
  the replay.
- Losses that are not to battles told apart from those that are: dismissed stacks and armies
  given away, which are rare and small.
- Necromancy: Skeletons raised after a battle raise the count and can hide a loss of Skeletons.
  Left as it is for now.
- Town captures as events of their own.
- A creature value chart; it may come later.
