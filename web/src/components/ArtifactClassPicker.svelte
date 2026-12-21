<script lang="ts">
    import TickBoxes from "./TickBoxes.svelte";
    import { game } from "../lib/game.svelte";
    import { ARTIFACT_CLASSES, ARTIFACT_CLASS_NAMES, cleanArtifactClasses } from "../lib/artifacts";

    const items = ARTIFACT_CLASSES.map((id) => ({ id, name: ARTIFACT_CLASS_NAMES[id] }));
</script>

<TickBoxes
    label="Artifact classes to show"
    {items}
    ticked={game.options.artifactClasses}
    testid="artifact-class"
    onchange={(ticked) => game.setOptions({ artifactClasses: cleanArtifactClasses(ticked) })}
/>
