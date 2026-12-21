// The Kingdom army strength strip of Army composition: a small line chart to choose the day by.

import { playerValues, visiblePlayers } from "./chart";
import { axisLabel } from "./format";
import type { XAxisMode } from "./options";
import type { ChartTheme } from "./theme.svelte";
import type { Dataset } from "./wasm/pkg/h3wasm";

/** The statistic the strip draws. */
export const STRIP_STAT = "armyStrength";

/** The ID of the series that carries the line on the day shown. */
export const DAY_LINE_ID = "day";

/** The ECharts option for the strip: a line per shown player, and a line on the day shown. */
export function strengthStripOption(
    dataset: Dataset,
    index: number,
    hidden: ReadonlySet<string>,
    xAxis: XAxisMode,
    theme: ChartTheme,
) {
    const series: object[] = visiblePlayers(dataset, hidden).map((player) => ({
        id: player.id,
        type: "line",
        data: playerValues(dataset, player, STRIP_STAT),
        // Days without a save are gaps.
        connectNulls: false,
        color: player.color,
        // A point on every day, so a value between two days without a save shows, as in the charts.
        showSymbol: true,
        symbolSize: 3,
        lineStyle: { width: 1.5 },
        silent: true,
    }));
    // The day shown, on a series of its own so it is there whoever is hidden.
    series.push({
        id: DAY_LINE_ID,
        type: "line",
        data: [],
        silent: true,
        markLine: {
            silent: true,
            symbol: "none",
            animation: false,
            label: { show: false },
            lineStyle: { color: theme.text, type: "solid", width: 1.5 },
            data: [{ xAxis: index }],
        },
    });
    return {
        animation: false,
        grid: { left: 8, right: 8, top: 8, bottom: 22 },
        xAxis: {
            type: "category",
            data: dataset.days.map((d) => axisLabel(d, xAxis)),
            boundaryGap: false,
            axisLabel: { color: theme.muted, hideOverlap: true },
            axisLine: { lineStyle: { color: theme.gridLine } },
            axisTick: { show: false },
        },
        yAxis: { type: "value", show: false, min: 0 },
        series,
    };
}
