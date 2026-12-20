# Resource pictures

The resource pictures shown in the chart tooltips: gold in the Gold chart, the other six in the
Resources chart and in its checkboxes. Each is named after the statistic's ID (for example
`wood.webp`) and shown in a 32 × 32 box.

## Source

Downloaded on 2026-12-19 from the Heroes 3 wiki:

| File | From |
| --- | --- |
| `gold.webp` | [Resource_gold.webp](https://heroes.thelazy.net/images/6/61/Resource_gold.webp), found on the wiki's [File:Resource_gold.webp](https://heroes.thelazy.net/index.php/File:Resource_gold.webp) page |
| `wood.webp` | [Resource_wood.webp](https://heroes.thelazy.net/images/3/39/Resource_wood.webp) |
| `mercury.webp` | [Resource_mercury.webp](https://heroes.thelazy.net/images/3/35/Resource_mercury.webp) |
| `ore.webp` | [Resource_ore.webp](https://heroes.thelazy.net/images/3/33/Resource_ore.webp) |
| `sulfur.webp` | [Resource_sulfur.webp](https://heroes.thelazy.net/images/d/d9/Resource_sulfur.webp) |
| `crystal.webp` | [Resource_crystal.webp](https://heroes.thelazy.net/images/5/56/Resource_crystal.webp) |
| `gems.webp` | [Resource_gem.webp](https://heroes.thelazy.net/images/f/f0/Resource_gem.webp) |

Wood, mercury, ore and sulfur are as downloaded. Gold, crystal and gems are animated on the
wiki, as on the adventure map; here they are cut down to their first frame, because a
moving picture on every tooltip line was distracting. The frame's image data is unchanged.

## Rights

The pictures are not ours and come with no licence. The wiki does not state one: its image pages
have none, and its disclaimer page does not exist. The art belongs to its owners, the owners of
Heroes of Might and Magic III (Ubisoft) and the Horn of the Abyss team.

They are used here in a non-commercial fan tool, pending permission from the Horn of the Abyss
team. If any owner asks, remove them, the `resourceIcon` pictures in the tooltips in
`web/src/lib/chart.ts` and in the checkboxes in `web/src/components/ResourcePicker.svelte`, and
the tests that check the pictures; the tooltips then show the names and values without pictures.
