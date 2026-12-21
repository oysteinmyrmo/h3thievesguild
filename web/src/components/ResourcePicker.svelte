<script lang="ts">
    import TickBoxes from "./TickBoxes.svelte";
    import { game } from "../lib/game.svelte";
    import { RESOURCE_IDS, RESOURCE_NAMES, cleanResources, resourceIcon } from "../lib/resources";

    const items = RESOURCE_IDS.map((id) => ({ id, name: RESOURCE_NAMES[id], icon: resourceIcon(id) }));
</script>

<TickBoxes
    label="Resources to add up"
    {items}
    ticked={game.options.resources}
    testid="resource"
    onchange={(ticked) => game.setOptions({ resources: cleanResources(ticked) })}
/>
