<script lang="ts">
    import DayStepper from "./DayStepper.svelte";
    import { columns, savedDays } from "../lib/composition";
    import { formatValue } from "../lib/format";
    import { game } from "../lib/game.svelte";
    import type { Dataset } from "../lib/wasm/pkg/h3wasm";

    /** Every shown player's creatures on one day, a column each. */
    let { dataset }: { dataset: Dataset } = $props();

    // Starts on the last day with a save, and again whenever the data set changes.
    let index = $derived(savedDays(dataset).at(-1) ?? 0);
    // All, in Best creature order, until the view offers Show and Order by.
    const shown = $derived(columns(dataset, index, game.hidden, game.names, "all", "best"));
</script>

<div class="composition">
    <DayStepper {dataset} {index} onchange={(i) => (index = i)} />
    <div class="columns">
        {#each shown as column (column.id)}
            <section class="column" data-testid={`composition-${column.id}`} aria-label={column.name}>
                <h3>
                    <span class="dot" style:background={column.color}></span>
                    <span class="name" style:color={column.color}>{column.name}</span>
                </h3>
                {#if column.note}
                    <p class="note">{column.note}</p>
                {:else}
                    <ul>
                        {#each column.creatures as creature, i (i)}
                            <li>
                                {#if creature.icon}
                                    <img src={`assets/${creature.icon}.png`} alt="" width="32" height="32" />
                                {:else}
                                    <span class="no-picture"></span>
                                {/if}
                                <span class="creature">{creature.name}</span>
                                <span class="count">{formatValue(creature.count, "count")}</span>
                            </li>
                        {/each}
                    </ul>
                {/if}
            </section>
        {/each}
    </div>
</div>

<style>
    .composition {
        display: flex;
        flex-direction: column;
        gap: 12px;
    }

    /* Columns side by side, wrapping onto more rows when they do not fit. Every creature is
       shown: the columns grow down the page as needed. */
    .columns {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(min(180px, 100%), 1fr));
        align-content: start;
        gap: 16px;
    }

    .column {
        min-width: 0;
        border-top: 1px solid var(--border);
        padding-top: 6px;
    }

    h3 {
        display: flex;
        align-items: center;
        gap: 6px;
        margin: 0 0 6px;
        font-size: 14px;
    }

    .dot {
        flex: none;
        width: 10px;
        height: 10px;
        border-radius: 50%;
    }

    .name {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    ul {
        margin: 0;
        padding: 0;
        list-style: none;
        display: grid;
        gap: 2px;
    }

    li {
        display: grid;
        grid-template-columns: 32px minmax(0, 1fr) auto;
        align-items: center;
        gap: 8px;
        font-size: 13px;
        color: var(--text);
    }

    img,
    .no-picture {
        display: block;
        width: 32px;
        height: 32px;
        /* The pictures are not square: fit them in without stretching. */
        object-fit: contain;
    }

    .creature {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .count {
        text-align: right;
        font-variant-numeric: tabular-nums;
    }

    .note {
        margin: 0;
        color: var(--text-muted);
        font-size: 13px;
    }
</style>
