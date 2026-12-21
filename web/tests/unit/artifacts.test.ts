import { describe, expect, it } from "vitest";
import {
    ARTIFACT_CHARTS,
    ARTIFACT_CLASSES,
    ARTIFACT_CLASS_NAMES,
    DEFAULT_ARTIFACT_CLASSES,
    artifactsTitle,
    cleanArtifactClasses,
    isArtifactChart,
    withArtifactCharts,
    type ArtifactClass,
} from "../../src/lib/artifacts";
import type { Dataset, PlayerSeries } from "../../src/lib/wasm/pkg/h3wasm";
import { ARTIFACTS, dataset } from "./saves";

const full = dataset(ARTIFACTS);

function player(shown: Dataset, id: string): PlayerSeries {
    const found = shown.players.find((p) => p.id === id);
    if (!found) {
        throw new Error(`no player ${id}`);
    }
    return found;
}

const red = (shown: Dataset) => player(shown, "red");

/** The 18 statistic IDs, value, count and best of each class. */
const CLASS_IDS = ["Treasure", "Minor", "Major", "Relic", "Combination", "Scrolls"];
const EIGHTEEN = CLASS_IDS.flatMap((c) => [`artifactValue${c}`, `artifactCount${c}`, `bestArtifact${c}`]);

/** A player with the rows given, every other statistic left as it is. */
function withRows(source: Dataset, id: string, rows: Record<string, (number | null)[]>, labels: Record<string, (string | null)[]> = {}): Dataset {
    return {
        ...source,
        players: source.players.map((p) =>
            p.id === id
                ? {
                      ...p,
                      values: { ...p.values, ...rows },
                      labels: { ...p.labels, ...labels },
                      icons: { ...p.icons, ...Object.fromEntries(Object.entries(labels).map(([k, v]) => [k, v.map((l) => (l ? `artifacts/${l}.gif` : null))])) },
                  }
                : p,
        ),
    };
}

describe("the artifact classes", () => {
    it("are listed in class order with their checkbox names, all but Combination ticked at first", () => {
        expect(ARTIFACT_CLASSES).toEqual(["treasure", "minor", "major", "relic", "combination", "scrolls"]);
        expect(ARTIFACT_CLASSES.map((c) => ARTIFACT_CLASS_NAMES[c])).toEqual([
            "Treasure", "Minor", "Major", "Relic", "Combination", "Spell scrolls",
        ]);
        expect(DEFAULT_ARTIFACT_CLASSES).toEqual(["treasure", "minor", "major", "relic", "scrolls"]);
    });

    it("are cleaned from storage: unknown names dropped, class order, anything but a list the default", () => {
        expect(cleanArtifactClasses(["relic", "nope", "treasure", "relic"])).toEqual(["treasure", "relic"]);
        expect(cleanArtifactClasses([])).toEqual([]);
        for (const value of [undefined, null, "relic", 7, { relic: true }]) {
            expect(cleanArtifactClasses(value)).toEqual(DEFAULT_ARTIFACT_CLASSES);
        }
        // A copy, so changing it leaves the default alone.
        expect(cleanArtifactClasses(undefined)).not.toBe(DEFAULT_ARTIFACT_CLASSES);
    });

    it("keep the default read-only, so no caller can change it", () => {
        // Checked by the type checker (npm run check): the default cannot be changed in place.
        const change = () => {
            // @ts-expect-error The default is read-only.
            DEFAULT_ARTIFACT_CLASSES.push("combination");
        };
        expect(typeof change).toBe("function");
    });
});

describe("the artifact charts", () => {
    it("replace the 18 statistics with three, in Artifacts after Kingdom", () => {
        const stats = withArtifactCharts(full, DEFAULT_ARTIFACT_CLASSES).playerStats;
        const ids = stats.map((s) => s.id);
        const towns = ids.indexOf("towns");
        expect(ids.slice(towns, towns + 5)).toEqual(["towns", "artifactValue", "artifactCount", "bestArtifact", "mapExplored"]);
        expect(ids.filter((id) => EIGHTEEN.includes(id))).toEqual([]);
        expect(stats.slice(towns + 1, towns + 4)).toEqual([
            { id: "artifactValue", name: "Artifact value", group: "Artifacts", unit: "count", description: "Cost of the heroes' artifacts; scrolls by spell level." },
            { id: "artifactCount", name: "Artifact count", group: "Artifacts", unit: "count", description: "Artifacts the heroes wear or carry." },
            { id: "bestArtifact", name: "Best artifact", group: "Artifacts", unit: "count", description: "Each player's most valuable artifact." },
        ]);
        expect(ARTIFACT_CHARTS).toEqual({ value: "artifactValue", count: "artifactCount", best: "bestArtifact" });
    });

    // Red on day 2 (index 1), from test_data/artifacts/info.txt: treasure 5,000 in 1, minor
    // 14,000 in 3, major 66,000 in 12, relic 6,000 in 1, combination 132,500 in 9, no scrolls.
    it("sum the value and count of the ticked classes", () => {
        const shown = red(withArtifactCharts(full, DEFAULT_ARTIFACT_CLASSES));
        expect(shown.values.artifactValue?.[1]).toBe(5000 + 14000 + 66000 + 6000);
        expect(shown.values.artifactCount?.[1]).toBe(1 + 3 + 12 + 1);
        const some = red(withArtifactCharts(full, ["major", "relic"]));
        expect(some.values.artifactValue?.[1]).toBe(72000);
        expect(some.values.artifactCount?.[1]).toBe(13);
        const all = red(withArtifactCharts(full, ARTIFACT_CLASSES));
        expect(all.values.artifactValue?.[1]).toBe(223500);
        expect(all.values.artifactCount?.[1]).toBe(26);
        // Day 1: only war machines and spell books, which do not count.
        expect(all.values.artifactValue?.[0]).toBe(0);
    });

    it("take the best of the ticked classes, with its name and picture", () => {
        const shown = red(withArtifactCharts(full, DEFAULT_ARTIFACT_CLASSES));
        expect(shown.values.bestArtifact?.[1]).toBe(10000);
        expect(shown.labels.bestArtifact?.[1]).toBe("Cape of Velocity");
        expect(shown.icons.bestArtifact?.[1]).toBe("artifacts/CapeOfVelocity.gif");
        const combination = red(withArtifactCharts(full, ARTIFACT_CLASSES));
        expect(combination.values.bestArtifact?.[1]).toBe(25000);
        expect(combination.labels.bestArtifact?.[1]).toBe("Admiral's Hat");
        // No scrolls: 0, with no name or picture.
        const scrolls = red(withArtifactCharts(full, ["scrolls"]));
        expect(scrolls.values.bestArtifact?.[1]).toBe(0);
        expect(scrolls.labels.bestArtifact?.[1]).toBeNull();
        expect(scrolls.icons.bestArtifact?.[1]).toBeNull();
        const green = player(withArtifactCharts(full, ["scrolls"]), "green");
        expect(green.labels.bestArtifact?.[1]).toBe("Spell scroll (Dimension Door)");
        expect(green.icons.bestArtifact?.[1]).toBe("artifacts/SpellScroll.webp");
    });

    it("name the first class on a tie", () => {
        const tied = withRows(
            full,
            "red",
            { bestArtifactTreasure: [7000], bestArtifactMinor: [7000], bestArtifactMajor: [0] },
            { bestArtifactTreasure: ["T"], bestArtifactMinor: ["M"], bestArtifactMajor: [null] },
        );
        const shown = red(withArtifactCharts(tied, ["treasure", "minor", "major"]));
        expect(shown.values.bestArtifact?.[0]).toBe(7000);
        expect(shown.labels.bestArtifact?.[0]).toBe("T");
        expect(shown.icons.bestArtifact?.[0]).toBe("artifacts/T.gif");
    });

    it("keep days empty when every class is empty: no save, or after the player is out", () => {
        // Out of the game on day 2: 0 that day, as for every statistic, and empty after.
        const rows = Object.fromEntries(EIGHTEEN.map((id) => [id, [3000, 0, null, null]]));
        const out = withRows(full, "blue", rows);
        for (const ticked of [DEFAULT_ARTIFACT_CLASSES, ["combination"] as ArtifactClass[]]) {
            const blue = player(withArtifactCharts(out, ticked), "blue");
            expect(blue.values.artifactValue).toEqual([ticked.length * 3000, 0, null, null]);
            expect(blue.values.artifactCount).toEqual([ticked.length * 3000, 0, null, null]);
            expect(blue.values.bestArtifact).toEqual([3000, 0, null, null]);
            expect(blue.labels.bestArtifact).toEqual([null, null, null, null]);
        }
    });

    it("show nothing when no class is ticked", () => {
        const shown = red(withArtifactCharts(full, []));
        for (const id of Object.values(ARTIFACT_CHARTS)) {
            expect(shown.values[id]).toEqual([null, null, null, null]);
        }
        expect(shown.labels.bestArtifact).toEqual([null, null, null, null]);
    });

    it("keep each player's 18 rows, for the tooltip", () => {
        const shown = red(withArtifactCharts(full, ["major"]));
        expect(shown.values.artifactValueMinor?.[1]).toBe(14000);
        expect(shown.labels.bestArtifactMajor?.[1]).toBe("Cape of Velocity");
    });

    it("leave a data set without the 18 statistics as it is, as a game remembered from before", () => {
        const old: Dataset = {
            ...full,
            playerStats: full.playerStats.filter((s) => !EIGHTEEN.includes(s.id)),
            players: full.players.map((p) => ({
                ...p,
                values: Object.fromEntries(Object.entries(p.values).filter(([id]) => !EIGHTEEN.includes(id))),
                labels: {},
                icons: {},
            })),
        };
        expect(withArtifactCharts(old, DEFAULT_ARTIFACT_CLASSES)).toBe(old);
    });

    it("leave the loaded data set as it was", () => {
        const before = structuredClone(full);
        withArtifactCharts(full, ["major", "relic"]);
        expect(full).toEqual(before);
    });

    it("tell their IDs apart from the others", () => {
        expect(["artifactValue", "artifactCount", "bestArtifact"].every(isArtifactChart)).toBe(true);
        for (const id of ["gold", "bestCreature", "artifactValueMajor", undefined]) {
            expect(isArtifactChart(id)).toBe(false);
        }
    });

    it("are titled with the ticked classes as images", () => {
        const value = withArtifactCharts(full, DEFAULT_ARTIFACT_CLASSES).playerStats.find((s) => s.id === "artifactValue")!;
        expect(artifactsTitle(value, ["relic", "major"])).toBe("Artifact value: major, relic");
        expect(artifactsTitle(value, ["scrolls", "treasure"])).toBe("Artifact value: treasure, spell scrolls");
    });
});
