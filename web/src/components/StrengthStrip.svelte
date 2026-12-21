<script lang="ts">
    import { onMount } from "svelte";
    import { playerValues, visiblePlayers } from "../lib/chart";
    import { nearestSavedDay, stepDay } from "../lib/composition";
    import { echarts } from "../lib/echarts";
    import { axisLabel } from "../lib/format";
    import { game } from "../lib/game.svelte";
    import { theme } from "../lib/theme.svelte";
    import type { Dataset } from "../lib/wasm/pkg/h3wasm";

    /** Kingdom army strength over the game, a line per shown player, to choose the day by. */
    let { dataset, index, onchange }: { dataset: Dataset; index: number; onchange: (index: number) => void } = $props();

    const STAT = "armyStrength";

    let element: HTMLDivElement;
    let chart = $state<ReturnType<typeof echarts.init> | undefined>(undefined);
    let dragging = false;

    const players = $derived(visiblePlayers(dataset, game.hidden));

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
        const colors = theme.current;
        const series: object[] = players.map((player) => ({
            id: player.id,
            type: "line",
            data: playerValues(dataset, player, STAT),
            // Days without a save are gaps.
            connectNulls: false,
            color: player.color,
            showSymbol: false,
            lineStyle: { width: 1.5 },
            silent: true,
        }));
        // The day shown, on a series of its own so it is there whoever is hidden.
        series.push({
            id: "day",
            type: "line",
            data: [],
            silent: true,
            markLine: {
                silent: true,
                symbol: "none",
                animation: false,
                label: { show: false },
                lineStyle: { color: colors.text, type: "solid", width: 1.5 },
                data: [{ xAxis: index }],
            },
        });
        chart?.setOption(
            {
                animation: false,
                grid: { left: 8, right: 8, top: 8, bottom: 22 },
                xAxis: {
                    type: "category",
                    data: dataset.days.map((d) => axisLabel(d, game.options.xAxis)),
                    boundaryGap: false,
                    axisLabel: { color: colors.muted, hideOverlap: true },
                    axisLine: { lineStyle: { color: colors.gridLine } },
                    axisTick: { show: false },
                },
                yAxis: { type: "value", show: false, min: 0 },
                series,
            },
            { notMerge: true },
        );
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

    /** The arrow keys step through the saved days here, and not through the charts. */
    function key(event: KeyboardEvent) {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
            return;
        }
        const by = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : undefined;
        if (by === undefined) {
            return;
        }
        event.preventDefault();
        event.stopPropagation();
        const to = stepDay(dataset, index, by);
        if (to !== undefined) {
            onchange(to);
        }
    }
</script>

<!-- A slider over the days: the columns below are its readout, and the day stepper does the same by buttons. -->
<div
    class="strip"
    bind:this={element}
    data-testid="strength-strip"
    data-players={players.map((p) => p.id).join(",")}
    role="slider"
    tabindex="0"
    aria-label="Kingdom army strength: choose the day"
    aria-valuemin={dataset.days[0]?.day}
    aria-valuemax={dataset.days.at(-1)?.day}
    aria-valuenow={dataset.days[index]?.day}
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
