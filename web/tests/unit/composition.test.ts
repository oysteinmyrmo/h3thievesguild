import { describe, expect, it } from "vitest";
import {
    ARMY_COMPOSITION_ID,
    columns,
    dayText,
    savedDays,
    stepDay,
    withArmyComposition,
} from "../../src/lib/composition";
import { categories } from "../../src/lib/sections";
import type { Dataset, Day, PlayerSeries } from "../../src/lib/wasm/pkg/h3wasm";
import { LONG_GAME, dataset } from "./saves";

const long = dataset(LONG_GAME);

function day(index: number, file: string | null): Day {
    return { day: index + 1, month: 1, week: 1, dayOfWeek: index + 1, label: `1-1-${index + 1}`, file };
}

function player(id: string, creatures: PlayerSeries["creatures"], eliminatedDay: number | null = null): PlayerSeries {
    return { id, name: id, color: "#000000", eliminatedDay, values: {}, labels: {}, icons: {}, creatures };
}

/** A made-up data set with saves on the days given (indices), and the players given. */
function madeUp(saved: number[], players: PlayerSeries[], length = 4): Dataset {
    const days = Array.from({ length }, (_, i) => day(i, saved.includes(i) ? `save ${i}` : null));
    return { ...long, days, players };
}

describe("Army composition", () => {
    it("comes last in Army", () => {
        const army = categories(withArmyComposition(long).playerStats).find((c) => c.group === "Army")!;
        expect(army.stats.map((s) => s.name).slice(-2)).toEqual(["Main hero army strength", "Army composition"]);
        expect(army.stats.at(-1)!.id).toBe(ARMY_COMPOSITION_ID);
    });

    it("does not change the data set given", () => {
        const before = long.playerStats.length;
        withArmyComposition(long);
        expect(long.playerStats).toHaveLength(before);
        expect(long.playerStats.some((s) => s.id === ARMY_COMPOSITION_ID)).toBe(false);
    });

    it("is left out for a game remembered without creature lists", () => {
        const old = { ...long, players: long.players.map(({ creatures: _, ...p }) => p as PlayerSeries) };
        expect(withArmyComposition(old)).toBe(old);
    });

    it("follows the legend order and leaves out hidden players", () => {
        const last = long.days.length - 1;
        const ids = columns(long, last, new Set(["blue"]), {}).map((c) => c.id);
        expect(ids).toEqual(long.players.map((p) => p.id).filter((id) => id !== "blue"));
    });

    it("says Vanquished from the day a player is out", () => {
        const tan = long.players.find((p) => p.id === "tan")!;
        expect(tan.eliminatedDay).not.toBeNull();
        const out = long.days.findIndex((d) => d.day === tan.eliminatedDay);
        for (const index of [out, long.days.length - 1]) {
            const column = columns(long, index, new Set(), {}).find((c) => c.id === "tan")!;
            expect(column.note).toBe("Vanquished");
            expect(column.creatures).toEqual([]);
        }
    });

    it("lists the creatures of a player in the game", () => {
        // Green is in the game at the end with no creatures; Orange has an army.
        const alive = long.players.find((p) => p.id === "orange")!;
        const column = columns(long, long.days.length - 1, new Set(), {}).find((c) => c.id === alive.id)!;
        expect(column.note).toBeNull();
        expect(column.creatures).toEqual(alive.creatures.at(-1));
        expect(column.creatures.length).toBeGreaterThan(0);
        expect(column.color).toBe(alive.color);
    });

    it("says No creatures for an empty list", () => {
        const d = madeUp([0], [player("red", [[], null, null, null])]);
        expect(columns(d, 0, new Set(), {})[0]).toMatchObject({ creatures: [], note: "No creatures" });
    });

    it("says Not in the game for a day without a list before the player is out", () => {
        const d = madeUp([0, 1], [player("red", [null, [], null, null], 3)]);
        expect(columns(d, 0, new Set(), {})[0]).toMatchObject({ creatures: [], note: "Not in the game" });
        expect(columns(d, 2, new Set(), {})[0]).toMatchObject({ creatures: [], note: "Vanquished" });
    });

    it("uses the given player names", () => {
        expect(columns(long, 0, new Set(), { red: "Ann" })[0]!.name).toBe("Ann");
    });

    it("steps over days without a save", () => {
        const d = madeUp([0, 1, 3], []);
        expect(savedDays(d)).toEqual([0, 1, 3]);
        expect(stepDay(d, 1, 1)).toBe(3);
        expect(stepDay(d, 3, -1)).toBe(1);
        expect(stepDay(d, 3, 1)).toBeUndefined();
        expect(stepDay(d, 0, -1)).toBeUndefined();
    });

    it("shows the day as the X-axis does", () => {
        const day51 = { ...day(0, "f"), day: 51, label: "2-3-2" };
        expect(dayText(day51, "day")).toBe("Day 51");
        expect(dayText(day51, "date")).toBe("2-3-2");
    });
});
