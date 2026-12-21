<script lang="ts">
    import { dayText, stepDay } from "../lib/composition";
    import { game } from "../lib/game.svelte";
    import type { Dataset } from "../lib/wasm/pkg/h3wasm";

    /** Previous and Next over the days with a save, and the day shown as the X-axis shows days. */
    let { dataset, index, onchange }: { dataset: Dataset; index: number; onchange: (index: number) => void } = $props();

    const day = $derived(dataset.days[index]);
    const previous = $derived(stepDay(dataset, index, -1));
    const next = $derived(stepDay(dataset, index, 1));
</script>

<div class="day-stepper" role="group" aria-label="Day">
    <button data-testid="previous-day" disabled={previous === undefined} onclick={() => previous !== undefined && onchange(previous)}>
        ‹ Previous day
    </button>
    <span class="day" data-testid="day-shown">{day ? dayText(day, game.options.xAxis) : ""}</span>
    <button data-testid="next-day" disabled={next === undefined} onclick={() => next !== undefined && onchange(next)}>
        Next day ›
    </button>
</div>

<style>
    .day-stepper {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
    }

    /* Wide enough for "Day 999" and "10-4-7", so the buttons stay put while stepping. */
    .day {
        min-width: 5.5em;
        font-weight: 600;
        text-align: center;
        font-variant-numeric: tabular-nums;
    }
</style>
