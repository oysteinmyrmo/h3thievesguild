// The Resources chart: the six resources other than gold in one chart, showing per player the
// sum of the resources the user ticked.
//
// It is the only chart not defined by the data set. The data set keeps its six resource
// statistics; `withResourcesChart` swaps them for the one the page shows.

import type { Dataset, StatInfo } from "./wasm/pkg/h3wasm";

/** The resources other than gold, in the game's order. */
export const RESOURCE_IDS = ["wood", "mercury", "ore", "sulfur", "crystal", "gems"] as const;

export type ResourceId = (typeof RESOURCE_IDS)[number];

export const RESOURCE_NAMES: Record<ResourceId, string> = {
    wood: "Wood",
    mercury: "Mercury",
    ore: "Ore",
    sulfur: "Sulfur",
    crystal: "Crystal",
    gems: "Gems",
};

export const RESOURCES_STAT_ID = "resources";

function isResource(id: unknown): id is ResourceId {
    return RESOURCE_IDS.includes(id as ResourceId);
}

/** The ticked resources from untrusted storage, in game order. Anything but a list ticks them all. */
export function cleanResources(value: unknown): ResourceId[] {
    if (!Array.isArray(value)) {
        return [...RESOURCE_IDS];
    }
    return RESOURCE_IDS.filter((id) => value.includes(id));
}

/**
 * The data set the page shows: the six resource statistics replaced by one Resources statistic,
 * where the first of them was, whose values are the sum of the ticked resources.
 *
 * A day stays empty when all six resources are empty there (no save, or the player out of the
 * game), and every day is empty when nothing is ticked. Players keep their six resource rows,
 * which the tooltip reads. The data set given is not changed.
 */
export function withResourcesChart(dataset: Dataset, ticked: readonly ResourceId[]): Dataset {
    const first = dataset.playerStats.findIndex((s) => isResource(s.id));
    const base = dataset.playerStats[first];
    if (!base) {
        return dataset;
    }
    // Spread, so any field a statistic has, now or later, carries over.
    const resources: StatInfo = { ...base, id: RESOURCES_STAT_ID, name: "Resources" };
    const others = dataset.playerStats.filter((s) => !isResource(s.id));
    const playerStats = [...others.slice(0, first), resources, ...others.slice(first)];
    // Each resource once, whatever the caller passed.
    const summed = RESOURCE_IDS.filter((id) => ticked.includes(id));
    const players = dataset.players.map((player) => {
        const rows = RESOURCE_IDS.map((id) => player.values[id]);
        const sums = dataset.days.map((_, day) => {
            if (summed.length === 0 || rows.every((row) => (row?.[day] ?? null) === null)) {
                return null;
            }
            return summed.reduce((sum, id) => sum + (player.values[id]?.[day] ?? 0), 0);
        });
        return { ...player, values: { ...player.values, [RESOURCES_STAT_ID]: sums } };
    });
    return { ...dataset, playerStats, players };
}

/** The ticked resources in game order, lower case: "wood, ore". */
function tickedNames(ticked: readonly ResourceId[]): string {
    return RESOURCE_IDS.filter((id) => ticked.includes(id))
        .map((id) => RESOURCE_NAMES[id].toLowerCase())
        .join(", ");
}

/** The title of the Resources chart as an image, such as "Resources: wood, ore". */
export function resourcesTitle(ticked: readonly ResourceId[]): string {
    return `Resources: ${tickedNames(ticked)}`;
}

/** The picture of a resource, as a path relative to the page. */
export function resourceIcon(id: "gold" | ResourceId): string {
    return `assets/resources/${id}.webp`;
}

/** The chart to show for an address: Resources for any single resource, which has no chart of its own. */
export function showsResources(statId: string | undefined): string | undefined {
    return isResource(statId) ? RESOURCES_STAT_ID : statId;
}
