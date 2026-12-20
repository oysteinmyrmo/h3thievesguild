import { describe, expect, it } from "vitest";
import {
    RESOURCE_IDS,
    cleanResources,
    resourceIcon,
    resourcesTitle,
    showsResources,
    withResourcesChart,
    type ResourceId,
} from "../../src/lib/resources";
import type { Dataset, PlayerSeries } from "../../src/lib/wasm/pkg/h3wasm";
import { RESOURCES, dataset } from "./saves";

function player(shown: Dataset, id: string): PlayerSeries {
    const found = shown.players.find((p) => p.id === id);
    if (!found) {
        throw new Error(`no player ${id}`);
    }
    return found;
}

const red = (shown: Dataset) => player(shown, "red");

describe("the Resources chart", () => {
    // Values from test_data/resources/info.txt.
    it("sums every resource when all are ticked", () => {
        const shown = withResourcesChart(dataset(RESOURCES), RESOURCE_IDS);
        expect(red(shown).values.resources).toEqual([10, 58, 98]);
    });

    it("sums only the ticked resources", () => {
        expect(red(withResourcesChart(dataset(RESOURCES), ["wood", "ore"])).values.resources).toEqual([5, 31, 40]);
        expect(red(withResourcesChart(dataset(RESOURCES), ["crystal"])).values.resources).toEqual([0, 5, 21]);
    });

    it("keeps days without a save, and days after a player is out, empty", () => {
        const gap = withResourcesChart(dataset([RESOURCES[0]!, RESOURCES[2]!]), RESOURCE_IDS);
        expect(red(gap).values.resources).toEqual([10, null, 98]);
        // Blue is vanquished on day 3: 0 that day, as for every statistic.
        expect(player(withResourcesChart(dataset(RESOURCES), RESOURCE_IDS), "blue").values.resources).toEqual([5, 54, 0]);
    });

    it("keeps a day empty when every resource is empty, not 0", () => {
        const full = dataset(RESOURCES);
        // As a player out of the game for more than a day: every resource empty after the day out.
        const out = {
            ...full,
            players: full.players.map((p) =>
                p.id === "blue"
                    ? { ...p, values: Object.fromEntries(Object.entries(p.values).map(([id, row]) => [id, [row[0] ?? null, 0, null]])) }
                    : p,
            ),
        };
        expect(player(withResourcesChart(out, RESOURCE_IDS), "blue").values.resources).toEqual([5, 0, null]);
        expect(player(withResourcesChart(out, ["wood"]), "blue").values.resources).toEqual([0, 0, null]);
    });

    it("replaces the six resource charts with Resources right after Gold", () => {
        const stats = withResourcesChart(dataset(RESOURCES), RESOURCE_IDS).playerStats;
        const ids = stats.map((s) => s.id);
        expect(ids.slice(0, 3)).toEqual(["gold", "resources", "armyStrength"]);
        expect(ids.filter((id) => RESOURCE_IDS.includes(id as ResourceId))).toEqual([]);
        expect(stats[1]).toEqual({ id: "resources", name: "Resources", group: "Economy", unit: "count", description: null });
    });

    it("shows nothing when no resource is ticked", () => {
        expect(red(withResourcesChart(dataset(RESOURCES), [])).values.resources).toEqual([null, null, null]);
    });

    it("keeps each player's six resource rows, for the tooltip", () => {
        const shown = withResourcesChart(dataset(RESOURCES), ["wood"]);
        expect(red(shown).values.ore).toEqual([5, 16, 21]);
    });

    it("leaves the loaded data set as it was", () => {
        const full = dataset(RESOURCES);
        const before = structuredClone(full);
        withResourcesChart(full, ["wood", "ore"]);
        expect(full).toEqual(before);
        expect(full.playerStats.map((s) => s.id)).toContain("wood");
        expect(red(full).values.resources).toBeUndefined();
    });

    it("names the ticked resources in the title, in game order", () => {
        expect(resourcesTitle(["wood", "ore"])).toBe("Resources: wood, ore");
        expect(resourcesTitle(["ore", "wood"])).toBe("Resources: wood, ore");
        expect(resourcesTitle(RESOURCE_IDS)).toBe("Resources: wood, mercury, ore, sulfur, crystal, gems");
    });

    it("cleans a stored choice", () => {
        expect(cleanResources(undefined)).toEqual([...RESOURCE_IDS]);
        expect(cleanResources(null)).toEqual([...RESOURCE_IDS]);
        expect(cleanResources("wood")).toEqual([...RESOURCE_IDS]);
        expect(cleanResources(["ore", "gold", "wood", "ore", 3])).toEqual(["wood", "ore"]);
        expect(cleanResources([])).toEqual([]);
    });

    it("opens Resources for an address naming a single resource", () => {
        for (const id of RESOURCE_IDS) {
            expect(showsResources(id)).toBe("resources");
        }
        expect(showsResources("gold")).toBe("gold");
        expect(showsResources("resources")).toBe("resources");
        expect(showsResources(undefined)).toBeUndefined();
    });

    it("finds each resource's picture in the assets folder", () => {
        expect(resourceIcon("gold")).toBe("assets/resources/gold.webp");
        expect(resourceIcon("gems")).toBe("assets/resources/gems.webp");
    });
});
