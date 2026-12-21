<script lang="ts">
    import DayStepper from "./DayStepper.svelte";
    import StrengthStrip from "./StrengthStrip.svelte";
    import { columns, savedDays } from "../lib/composition";
    import { formatValue } from "../lib/format";
    import { game } from "../lib/game.svelte";
    import type { Dataset } from "../lib/wasm/pkg/h3wasm";

    /** Every shown player's creatures on one day, a column each. */
    let { dataset }: { dataset: Dataset } = $props();

    // The page makes a new data set whenever an option changes, but the days stay the same
    // list: the day shown follows the days only, so Show and Order by leave it where it was.
    const days = $derived(dataset.days);
    // Starts on the last day with a save, and again for another game.
    let index = $derived(savedDays({ days }).at(-1) ?? 0);
    const shown = $derived(
        columns(dataset, index, game.hidden, game.names, game.options.compositionTop, game.options.compositionOrder),
    );
</script>

<div class="composition">
    <div class="strip">
        <span class="strip-name">Kingdom army strength</span>
        <StrengthStrip {dataset} {index} onchange={(i) => (index = i)} />
    </div>
    <DayStepper {dataset} {index} onchange={(i) => (index = i)} />
    <div class="columns">
        {#each shown as column (column.id)}
            <section class="column" data-testid={`composition-${column.id}`} aria-label={column.name}>
                <h3>
                    <span class="dot" style:background={column.color}></span>
                    <span class="name">{column.name}</span>
                    {#if column.strength !== null}
                        <span class="strength" data-testid={`composition-strength-${column.id}`}>
                            {formatValue(column.strength, "count")}
                        </span>
                    {/if}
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
                    {#if column.more > 0}
                        <p class="more" data-testid={`composition-more-${column.id}`}>and {column.more} more</p>
                    {/if}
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

    /* Narrower than the strip's last drawing when the window shrinks, so it can redraw to fit. */
    .strip {
        display: grid;
        gap: 4px;
        min-width: 0;
    }

    .strip-name {
        color: var(--text-muted);
        font-size: 12px;
    }

    .name {
        min-width: 0;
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

    /* The strength lines up with the counts below it. */
    .strength {
        margin-left: auto;
        color: var(--text-muted);
        font-weight: 400;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
    }

    .more {
        margin: 4px 0 0;
        color: var(--text-muted);
        font-size: 13px;
    }

    .note {
        margin: 0;
        color: var(--text-muted);
        font-size: 13px;
    }
</style>
