import { describe, expect, it } from "vitest";
import {
    ARMY_COMPOSITION_ID,
    columns,
    dayText,
    nearestSavedDay,
    savedDays,
    stepDay,
    withArmyComposition,
} from "../../src/lib/composition";
import { categories } from "../../src/lib/sections";
import type { CreatureCount, Dataset, Day, PlayerSeries } from "../../src/lib/wasm/pkg/h3wasm";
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

    it("is left out for a game remembered without creature values", () => {
        // Lists remembered before each creature had its value cannot be ordered by Highest value.
        const old = {
            ...long,
            players: long.players.map((p) => ({
                ...p,
                creatures: p.creatures.map((list) => list?.map(({ value: _, ...c }) => c as CreatureCount) ?? null),
            })),
        };
        expect(old.players.some((p) => p.creatures.some((list) => list !== null && list.length > 0))).toBe(true);
        expect(withArmyComposition(old)).toBe(old);
    });

    it("follows the legend order and leaves out hidden players", () => {
        const last = long.days.length - 1;
        const ids = columns(long, last, new Set(["blue"]), {}, "all", "best").map((c) => c.id);
        expect(ids).toEqual(long.players.map((p) => p.id).filter((id) => id !== "blue"));
    });

    it("says Vanquished from the day a player is out", () => {
        const tan = long.players.find((p) => p.id === "tan")!;
        expect(tan.eliminatedDay).not.toBeNull();
        const out = long.days.findIndex((d) => d.day === tan.eliminatedDay);
        for (const index of [out, long.days.length - 1]) {
            const column = columns(long, index, new Set(), {}, "all", "best").find((c) => c.id === "tan")!;
            expect(column.note).toBe("Vanquished");
            expect(column.creatures).toEqual([]);
        }
    });

    it("lists the creatures of a player in the game", () => {
        // Green is in the game at the end with no creatures; Orange has an army.
        const alive = long.players.find((p) => p.id === "orange")!;
        const column = columns(long, long.days.length - 1, new Set(), {}, "all", "best").find((c) => c.id === alive.id)!;
        expect(column.note).toBeNull();
        expect(column.creatures).toEqual(alive.creatures.at(-1));
        expect(column.creatures.length).toBeGreaterThan(0);
        expect(column.color).toBe(alive.color);
    });

    it("says No creatures for an empty list", () => {
        const d = madeUp([0], [player("red", [[], null, null, null])]);
        expect(columns(d, 0, new Set(), {}, "all", "best")[0]).toMatchObject({ creatures: [], note: "No creatures" });
    });

    it("says Not in the game for a day without a list before the player is out", () => {
        const d = madeUp([0, 1], [player("red", [null, [], null, null], 3)]);
        expect(columns(d, 0, new Set(), {}, "all", "best")[0]).toMatchObject({ creatures: [], note: "Not in the game" });
        expect(columns(d, 2, new Set(), {}, "all", "best")[0]).toMatchObject({ creatures: [], note: "Vanquished" });
    });

    it("uses the given player names", () => {
        expect(columns(long, 0, new Set(), { red: "Ann" }, "all", "best")[0]!.name).toBe("Ann");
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

    it("steps to the nearest saved day, the earlier one on a tie", () => {
        const d = madeUp([0, 1, 3], [], 5);
        expect(nearestSavedDay(d, 2)).toBe(1);
        expect(nearestSavedDay(d, 3)).toBe(3);
        expect(nearestSavedDay(d, 4)).toBe(3);
        expect(nearestSavedDay(d, 0)).toBe(0);
    });
});

/** A made-up creature: its name, count and value per creature. */
function creature(name: string, count: number, value: number): CreatureCount {
    return { name, icon: null, count, value };
}

describe("Army composition columns, cut and ordered", () => {
    // In Best creature order, as Rust gives it.
    const army = [
        creature("Archangel", 1, 5000),
        creature("Champion", 2, 2000),
        creature("Monk", 30, 600),
        creature("Griffin", 51, 350),
        creature("Pikeman", 300, 100),
    ];
    const one = (top: Parameters<typeof columns>[4], order: Parameters<typeof columns>[5], list = army) =>
        columns(madeUp([0], [player("red", [list, null, null, null])]), 0, new Set(), {}, top, order)[0]!;

    it("shows the top creatures and counts the rest", () => {
        const column = one(3, "best");
        expect(column.creatures.map((c) => c.name)).toEqual(["Archangel", "Champion", "Monk"]);
        expect(column.more).toBe(2);
    });

    it("shows every creature for All, or when the list is no longer than the top", () => {
        expect(one("all", "best")).toMatchObject({ creatures: army, more: 0 });
        expect(one(7, "best")).toMatchObject({ creatures: army, more: 0 });
        expect(one(3, "best", [])).toMatchObject({ creatures: [], more: 0, note: "No creatures" });
    });

    it("orders by count times value, equal totals keeping the Best creature order", () => {
        // Totals: Pikeman 30,000, Monk 18,000, Griffin 17,850, Archangel 5,000, Champion 4,000.
        expect(one("all", "total").creatures.map((c) => c.name)).toEqual(["Pikeman", "Monk", "Griffin", "Archangel", "Champion"]);
        // Three equal totals of 4,000 keep the order they came in.
        const tied = [creature("Angel", 1, 4000), creature("Unicorn", 2, 2000), creature("Pegasus", 8, 500)];
        expect(one("all", "total", tied).creatures.map((c) => c.name)).toEqual(["Angel", "Unicorn", "Pegasus"]);
    });

    it("orders before cutting", () => {
        const column = one(3, "total");
        expect(column.creatures.map((c) => c.name)).toEqual(["Pikeman", "Monk", "Griffin"]);
        expect(column.more).toBe(2);
    });

    it("gives each column the player's Kingdom army strength that day", () => {
        const last = long.days.length - 1;
        const orange = long.players.find((p) => p.id === "orange")!;
        const column = columns(long, last, new Set(), {}, 7, "best").find((c) => c.id === "orange")!;
        expect(column.strength).toBe(orange.values.armyStrength![last]);
        expect(column.strength).toBeGreaterThan(0);
        const d = madeUp([0, 1], [{ ...player("red", [[], [], null, null]), values: { armyStrength: [120, null, null, null] } }]);
        expect(columns(d, 0, new Set(), {}, 7, "best")[0]!.strength).toBe(120);
        expect(columns(d, 1, new Set(), {}, 7, "best")[0]!.strength).toBeNull();
        expect(columns(d, 2, new Set(), {}, 7, "best")[0]!.strength).toBeNull();
    });
});
