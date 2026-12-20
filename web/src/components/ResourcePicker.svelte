<script lang="ts">
    import { game } from "../lib/game.svelte";
    import { RESOURCE_IDS, RESOURCE_NAMES, resourceIcon, type ResourceId } from "../lib/resources";

    /** Tick or untick one resource, keeping the choice in game order. */
    function toggle(id: ResourceId, on: boolean) {
        const ticked = game.options.resources;
        game.setOptions({ resources: RESOURCE_IDS.filter((r) => (r === id ? on : ticked.includes(r))) });
    }
</script>

<div class="picker" role="group" aria-label="Resources to add up">
    {#each RESOURCE_IDS as id (id)}
        {@const ticked = game.options.resources.includes(id)}
        <label class="resource" class:ticked>
            <input
                type="checkbox"
                data-testid={`resource-${id}`}
                checked={ticked}
                onchange={(e) => toggle(id, e.currentTarget.checked)}
            />
            <img src={resourceIcon(id)} alt="" width="32" height="32" />
            <span>{RESOURCE_NAMES[id]}</span>
        </label>
    {/each}
</div>

<style>
    /* One chip per resource, wrapping onto more lines on narrow screens. */
    .picker {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 8px;
    }

    .resource {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 2px 10px 2px 8px;
        border: 1px solid var(--border);
        border-radius: 999px;
        background: var(--surface);
        color: var(--text-muted);
        cursor: pointer;
        user-select: none;
    }

    .resource.ticked {
        border-color: var(--accent);
        color: var(--text);
    }

    .resource:focus-within {
        outline: 2px solid var(--accent);
        outline-offset: 1px;
    }

    input {
        margin: 0;
        accent-color: var(--accent);
    }

    img {
        display: block;
        width: 32px;
        height: 32px;
        /* The pictures are not square: fit them in without stretching. */
        object-fit: contain;
    }

    /* An unticked resource's picture is faded, so the ticked ones stand out. */
    .resource:not(.ticked) img {
        opacity: 0.45;
    }
</style>
