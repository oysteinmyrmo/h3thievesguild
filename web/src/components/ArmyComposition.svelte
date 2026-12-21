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

    /** The creature's name over its picture while the pointer is on it: at once, unlike the browser's own. */
    let tip = $state<{ name: string; picture: DOMRect } | undefined>(undefined);
    let tipElement = $state<HTMLDivElement | undefined>(undefined);
    let tipAt = $state<{ left: number; top: number } | undefined>(undefined);
    const MARGIN = 4;
    const GAP = 6;

    // Above the picture, centred, and moved in from the window's edges; below it when there is no room above.
    $effect(() => {
        if (!tip || !tipElement) {
            tipAt = undefined;
            return;
        }
        const { width, height } = tipElement.getBoundingClientRect();
        const centre = tip.picture.left + tip.picture.width / 2;
        const left = Math.min(Math.max(centre - width / 2, MARGIN), window.innerWidth - width - MARGIN);
        const above = tip.picture.top - height - GAP;
        tipAt = { left: Math.max(left, MARGIN), top: above >= MARGIN ? above : tip.picture.bottom + GAP };
    });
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
                <!-- Two lines, so the columns can be narrow: who, then their strength or why there is nothing below. -->
                <h3>
                    <span class="who" title={column.name}>
                        <span class="dot" style:background={column.color}></span>
                        <span class="name">{column.name}</span>
                    </span>
                    {#if column.note}
                        <span class="note">{column.note}</span>
                    {:else if column.strength !== null}
                        <span class="strength" data-testid={`composition-strength-${column.id}`}>
                            {formatValue(column.strength, "count")}
                        </span>
                    {/if}
                </h3>
                {#if !column.note}
                    <!-- The picture and the count; the name is the picture's text, shown on hover. -->
                    <ul>
                        {#each column.creatures as creature, i (i)}
                            <li>
                                {#if creature.icon}
                                    <img
                                        src={`assets/${creature.icon}.png`}
                                        alt={creature.name}
                                        width="32"
                                        height="32"
                                        onpointerenter={(e) =>
                                            (tip = { name: creature.name, picture: e.currentTarget.getBoundingClientRect() })}
                                        onpointerleave={() => (tip = undefined)}
                                    />
                                {:else}
                                    <span class="no-picture" title={creature.name}>{creature.name}</span>
                                {/if}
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
    {#if tip}
        <div
            class="tip"
            role="tooltip"
            bind:this={tipElement}
            style:left={`${tipAt?.left ?? 0}px`}
            style:top={`${tipAt?.top ?? 0}px`}
            style:visibility={tipAt ? "visible" : "hidden"}
        >
            {tip.name}
        </div>
    {/if}
</div>

<style>
    .composition {
        display: flex;
        flex-direction: column;
        gap: 12px;
    }

    /* Columns side by side, wrapping onto more rows when they do not fit. The columns grow down
       the page as far as Show lets them. */
    .columns {
        display: grid;
        /* Narrow enough for eight players across on a wide screen; a picture and a five-digit count still fit. */
        grid-template-columns: repeat(auto-fill, minmax(min(84px, 100%), 1fr));
        align-content: start;
        gap: 12px;
    }

    .column {
        min-width: 0;
        border-top: 1px solid var(--border);
        padding-top: 6px;
    }

    h3 {
        display: grid;
        gap: 2px;
        margin: 0 0 6px;
        font-size: 14px;
    }

    .who {
        display: flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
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

    /* No wider than the column, so a long name without a picture is cut short rather than
       spilling into the next column. */
    li {
        display: flex;
        min-width: 0;
        align-items: center;
        gap: 6px;
        font-size: 13px;
        color: var(--text);
    }

    img {
        display: block;
        flex: none;
        width: 32px;
        height: 32px;
        /* The pictures are not square: fit them in without stretching. */
        object-fit: contain;
    }

    /* A creature without a picture: its name in a box the picture's height, cut short with "…".
       A block, not a flex box: text-overflow works only on a block. */
    .no-picture {
        display: block;
        min-width: 32px;
        height: 32px;
        line-height: 32px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: 12px;
        color: var(--text-muted);
    }

    /* Right after its picture, so it reads as that player's and not the next column's. */
    .count {
        flex: none;
        font-variant-numeric: tabular-nums;
    }

    /* As the charts' tooltips: the page's surface, border and text colours. Placed by the script. */
    .tip {
        position: fixed;
        z-index: 10;
        padding: 4px 8px;
        border: 1px solid var(--border);
        border-radius: 4px;
        background: var(--surface);
        color: var(--text);
        box-shadow: 1px 2px 10px rgba(0, 0, 0, 0.2);
        font-size: 13px;
        white-space: nowrap;
        pointer-events: none;
    }

    .strength {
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
        color: var(--text-muted);
        font-size: 13px;
        font-weight: 400;
    }
</style>
