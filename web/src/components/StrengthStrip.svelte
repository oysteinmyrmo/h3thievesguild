<script lang="ts">
    import { onMount } from "svelte";
    import { dayText, nearestSavedDay, savedDays, stepDay } from "../lib/composition";
    import { echarts } from "../lib/echarts";
    import { game } from "../lib/game.svelte";
    import { DAY_LINE_ID, VANQUISHED_ID, strengthStripOption } from "../lib/strip";
    import { theme } from "../lib/theme.svelte";
    import type { Dataset } from "../lib/wasm/pkg/h3wasm";

    /** Kingdom army strength over the game, a line per shown player, to choose the day by. */
    let { dataset, index, onchange }: { dataset: Dataset; index: number; onchange: (index: number) => void } = $props();

    let element: HTMLDivElement;
    let chart = $state<ReturnType<typeof echarts.init> | undefined>(undefined);
    let dragging = false;

    /** What the chart holds after each drawing: the players' series and the day line's day, for the tests to read. */
    let drawn = $state<{ series: string; dayLine: string }>({ series: "", dayLine: "" });
    const shownDay = $derived(dataset.days[index]);

    onMount(() => {
        chart = echarts.init(element);
        const resize = new ResizeObserver(() => chart?.resize());
        resize.observe(element);
        return () => {
            resize.disconnect();
            chart?.dispose();
        };
    });

    $effect(() => {
        if (!chart) {
            return;
        }
        chart.setOption(strengthStripOption(dataset, index, game.hidden, game.options.xAxis, theme.current), {
            notMerge: true,
        });
        const series = (chart.getOption().series ?? []) as { id?: string; markLine?: { data?: { xAxis?: unknown }[] } }[];
        drawn = {
            series: series
                .map((s) => s.id)
                .filter((id) => id !== DAY_LINE_ID && id !== VANQUISHED_ID)
                .join(","),
            dayLine: String(series.find((s) => s.id === DAY_LINE_ID)?.markLine?.data?.[0]?.xAxis ?? ""),
        };
    });

    /** The saved day nearest to where the pointer is along the strip. */
    function pick(event: PointerEvent) {
        if (!chart) {
            return;
        }
        const rect = element.getBoundingClientRect();
        const at = chart.convertFromPixel({ xAxisIndex: 0 }, event.clientX - rect.left);
        const last = dataset.days.length - 1;
        const day = Math.min(Math.max(Math.round(Number(at)), 0), last);
        if (Number.isFinite(day)) {
            const saved = nearestSavedDay(dataset, day);
            if (saved !== index) {
                onchange(saved);
            }
        }
    }

    function down(event: PointerEvent) {
        // The main button only: a right-click opens the menu and leaves the day.
        if (event.button !== 0) {
            return;
        }
        dragging = true;
        element.setPointerCapture(event.pointerId);
        pick(event);
    }

    function move(event: PointerEvent) {
        if (dragging) {
            pick(event);
        }
    }

    function up(event: PointerEvent) {
        dragging = false;
        if (element.hasPointerCapture(event.pointerId)) {
            element.releasePointerCapture(event.pointerId);
        }
    }

    /**
     * As a slider: the arrow keys step through the saved days here, and not through the charts;
     * Home and End go to the first and last saved day.
     */
    function key(event: KeyboardEvent) {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
            return;
        }
        let to: number | undefined;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            to = stepDay(dataset, index, event.key === "ArrowLeft" ? -1 : 1);
        } else if (event.key === "Home" || event.key === "End") {
            const saved = savedDays(dataset);
            to = event.key === "Home" ? saved[0] : saved.at(-1);
        } else {
            return;
        }
        event.preventDefault();
        event.stopPropagation();
        if (to !== undefined && to !== index) {
            onchange(to);
        }
    }
</script>

<!-- A slider over the days: the columns below are its readout, and the day stepper does the same by buttons. -->
<div
    class="strip"
    bind:this={element}
    data-testid="strength-strip"
    data-series={drawn.series}
    data-day-line={drawn.dayLine}
    role="slider"
    tabindex="0"
    aria-label="Kingdom army strength: choose the day"
    aria-valuemin={dataset.days[0]?.day}
    aria-valuemax={dataset.days.at(-1)?.day}
    aria-valuenow={shownDay?.day}
    aria-valuetext={shownDay ? dayText(shownDay, game.options.xAxis) : undefined}
    onpointerdown={down}
    onpointermove={move}
    onpointerup={up}
    onpointercancel={up}
    onkeydown={key}
></div>

<style>
    .strip {
        width: 100%;
        min-width: 0;
        height: 150px;
        overflow: hidden;
        cursor: ew-resize;
        /* Dragging along the strip chooses days rather than scrolling the page sideways. */
        touch-action: pan-y;
        border: 1px solid var(--border);
        border-radius: 8px;
    }

    .strip:focus-visible {
        outline: 2px solid var(--accent);
        outline-offset: 2px;
    }
</style>
