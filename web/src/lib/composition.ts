// Army composition: every player's creatures on one day, side by side.
//
// It is not a chart. It joins the Army category as a statistic, so the category list, Previous
// and Next reach it as they reach the charts, and the page draws a view in place of a chart for
// its ID. Rust sorts and names the creatures; this picks the day and the players, orders by
// Highest value when asked, and cuts each list to the top creatures.

import { displayName, type PlayerNames } from "./names";
import type { CompositionOrder, CompositionTop, XAxisMode } from "./options";
import type { CreatureCount, Dataset, Day, StatInfo } from "./wasm/pkg/h3wasm";

export const ARMY_COMPOSITION_ID = "armyComposition";

/**
 * The data set the page shows, with Army composition right after the last Army statistic. A
 * game remembered from before the creature lists has none to show, so it is left out until the
 * saves are loaded again. The data set given is not changed.
 */
export function withArmyComposition(dataset: Dataset): Dataset {
    // Remembered data comes from storage, whatever its type says. Lists remembered before
    // each creature had its value cannot be ordered by it, so they count as missing too.
    const usable = (p: Dataset["players"][number]) =>
        Array.isArray(p.creatures) &&
        p.creatures.every((list) => list === null || (Array.isArray(list) && list.every((c) => typeof c?.value === "number")));
    if (!dataset.players.every(usable)) {
        return dataset;
    }
    const last = dataset.playerStats.map((s) => s.group).lastIndexOf("Army");
    const base = dataset.playerStats[last];
    if (!base) {
        return dataset;
    }
    // Spread, so any field a statistic has, now or later, carries over.
    const composition: StatInfo = { ...base, id: ARMY_COMPOSITION_ID, name: "Army composition", description: null };
    const playerStats = [...dataset.playerStats.slice(0, last + 1), composition, ...dataset.playerStats.slice(last + 1)];
    return { ...dataset, playerStats };
}

/** The indices of the days with a save. */
export function savedDays(dataset: Pick<Dataset, "days">): number[] {
    return dataset.days.flatMap((day, index) => (day.file !== null ? [index] : []));
}

/** The next day with a save before (-1) or after (1) the one given, or undefined if there is none. */
export function stepDay(dataset: Dataset, index: number, by: -1 | 1): number | undefined {
    const saved = savedDays(dataset);
    return by === 1 ? saved.find((i) => i > index) : saved.filter((i) => i < index).pop();
}

/** The day with a save nearest to the one given; of two as near, the earlier. The day itself if there are none. */
export function nearestSavedDay(dataset: Dataset, index: number): number {
    let best: number | undefined;
    for (const saved of savedDays(dataset)) {
        if (best === undefined || Math.abs(saved - index) < Math.abs(best - index)) {
            best = saved;
        }
    }
    return best ?? index;
}

/** The day as the X-axis shows it: "Day 51", or its date, "2-3-4". */
export function dayText(day: Pick<Day, "day" | "label">, xAxis: XAxisMode): string {
    return xAxis === "day" ? `Day ${day.day}` : day.label;
}

/** One player's column: their creatures on the day, or a note saying why there are none. */
export interface Column {
    id: string;
    name: string;
    color: string;
    /** The creatures shown: the top ones, in the order chosen. */
    creatures: CreatureCount[];
    /** How many creature types are left out. */
    more: number;
    note: string | null;
    /** Kingdom army strength that day, as its chart gives it, or null if there is none. */
    strength: number | null;
}

/** The list in the order chosen. Rust gives it in Best creature order; sorting is stable, so equal totals keep it. */
function ordered(list: readonly CreatureCount[], order: CompositionOrder): CreatureCount[] {
    return order === "total" ? [...list].sort((a, b) => b.count * b.value - a.count * a.value) : [...list];
}

/** A column per player not hidden, in the data set's order, which is the legend's. */
export function columns(
    dataset: Dataset,
    dayIndex: number,
    hidden: ReadonlySet<string>,
    names: PlayerNames,
    top: CompositionTop,
    order: CompositionOrder,
): Column[] {
    const day = dataset.days[dayIndex];
    return dataset.players
        .filter((player) => !hidden.has(player.id))
        .map((player) => {
            const list = player.creatures[dayIndex] ?? null;
            let note: string | null = null;
            if (list === null) {
                const out = player.eliminatedDay !== null && day !== undefined && player.eliminatedDay <= day.day;
                note = out ? "Vanquished" : "Not in the game";
            } else if (list.length === 0) {
                note = "No creatures";
            }
            const all = ordered(list ?? [], order);
            const creatures = top === "all" ? all : all.slice(0, top);
            return {
                id: player.id,
                name: displayName(player, names),
                color: player.color,
                creatures,
                more: all.length - creatures.length,
                note,
                strength: player.values.armyStrength?.[dayIndex] ?? null,
            };
        });
}
