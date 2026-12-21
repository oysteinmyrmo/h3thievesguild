import { describe, expect, it } from "vitest";
import { DAY_LINE_ID, strengthStripOption } from "../../src/lib/strip";
import type { ChartTheme } from "../../src/lib/theme.svelte";
import { LONG_GAME, dataset } from "./saves";

const THEME: ChartTheme = { text: "#111111", muted: "#666666", gridLine: "#dddddd", missing: "#eeeeee", tooltipBackground: "#ffffff" };

interface Series {
    id: string;
    data: (number | null)[];
    showSymbol?: boolean;
    symbolSize?: number;
    markLine?: { data: { xAxis: number }[] };
}

const series = (option: ReturnType<typeof strengthStripOption>) => option.series as Series[];

describe("the Kingdom army strength strip", () => {
    // Saves on the first, third and fifth days: every value has a day without a save on each side.
    const gaps = dataset([LONG_GAME[0]!, LONG_GAME[2]!, LONG_GAME[4]!]);

    it("draws a value between two days without a save as a point", () => {
        expect(gaps.days.map((d) => d.file !== null)).toEqual([true, false, true, false, true]);
        const players = series(strengthStripOption(gaps, 4, new Set(), "day", THEME)).filter((s) => s.id !== DAY_LINE_ID);
        expect(players.length).toBeGreaterThan(0);
        for (const s of players) {
            expect(s.data[1]).toBeNull();
            expect(s.showSymbol, s.id).toBe(true);
            expect(s.symbolSize, s.id).toBeGreaterThanOrEqual(2);
            expect(s.symbolSize, s.id).toBeLessThanOrEqual(3);
        }
    });

    it("draws a line per shown player and a line on the day shown", () => {
        const option = strengthStripOption(gaps, 2, new Set(["blue"]), "day", THEME);
        expect(series(option).map((s) => s.id)).toEqual([...gaps.players.map((p) => p.id).filter((id) => id !== "blue"), DAY_LINE_ID]);
        expect(series(option).at(-1)!.markLine!.data).toEqual([{ xAxis: 2 }]);
    });

    it("draws only the day line when every player is hidden", () => {
        const option = strengthStripOption(gaps, 0, new Set(gaps.players.map((p) => p.id)), "day", THEME);
        expect(series(option).map((s) => s.id)).toEqual([DAY_LINE_ID]);
    });
});
