import { describe, expect, it } from "vitest";
import { chartTitle, chartTitleText, exportedStats, fileName, printable } from "../../src/lib/export";
import { ARMY_COMPOSITION_ID, withArmyComposition } from "../../src/lib/composition";
import { RESOURCE_IDS, withResourcesChart } from "../../src/lib/resources";
import { DEFAULT_ARTIFACT_CLASSES, withArtifactCharts } from "../../src/lib/artifacts";
import { crc32, zipStore } from "../../src/lib/zip";
import type { StatInfo } from "../../src/lib/wasm/pkg/h3wasm";
import { ARTIFACTS, RESOURCES, dataset } from "./saves";

/** The entries of a ZIP file, read back through its central directory. */
function readZip(zip: Uint8Array): { name: string; data: Uint8Array; crc: number; flags: number }[] {
    const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
    const end = zip.length - 22;
    expect(view.getUint32(end, true)).toBe(0x06054b50);
    const count = view.getUint16(end + 10, true);
    let pos = view.getUint32(end + 16, true);
    const entries = [];
    for (let i = 0; i < count; i++) {
        expect(view.getUint32(pos, true)).toBe(0x02014b50);
        const flags = view.getUint16(pos + 8, true);
        const method = view.getUint16(pos + 10, true);
        const crc = view.getUint32(pos + 16, true);
        const size = view.getUint32(pos + 20, true);
        const nameLength = view.getUint16(pos + 28, true);
        const local = view.getUint32(pos + 42, true);
        const name = new TextDecoder().decode(zip.subarray(pos + 46, pos + 46 + nameLength));
        expect(method).toBe(0);
        // The local header agrees and the data follows it.
        expect(view.getUint32(local, true)).toBe(0x04034b50);
        expect(view.getUint32(local + 14, true)).toBe(crc);
        const localNameLength = view.getUint16(local + 26, true);
        const start = local + 30 + localNameLength + view.getUint16(local + 28, true);
        entries.push({ name, data: zip.subarray(start, start + size), crc, flags });
        pos += 46 + nameLength + view.getUint16(pos + 30, true) + view.getUint16(pos + 32, true);
    }
    return entries;
}

describe("zip", () => {
    it("computes CRC-32", () => {
        expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
        expect(crc32(new Uint8Array())).toBe(0);
    });

    it("stores files that read back unchanged, with UTF-8 names", () => {
        const files = [
            { name: "Ålesund - Gold.png", data: new Uint8Array([137, 80, 78, 71, 0, 255]) },
            { name: "empty.png", data: new Uint8Array() },
            { name: "big.bin", data: Uint8Array.from({ length: 70_000 }, (_, i) => i % 251) },
        ];
        const entries = readZip(zipStore(files, new Date(2026, 10, 15, 21, 40, 0)));
        expect(entries.map((e) => e.name)).toEqual(files.map((f) => f.name));
        entries.forEach((entry, i) => {
            expect(entry.data).toEqual(files[i]!.data);
            expect(entry.crc).toBe(crc32(files[i]!.data));
            expect(entry.flags & (1 << 11)).not.toBe(0);
        });
    });

    it("writes an empty archive", () => {
        expect(readZip(zipStore([]))).toEqual([]);
    });
});

describe("file names", () => {
    it("removes control characters, which some maps have in their names", () => {
        expect(printable("\u0012\u0001Tags\u0001Simon\u00022025.11.13\u0002FFA_7M")).toBe("Tags Simon 2025.11.13 FFA_7M");
    });

    it("are safe on every file system and never empty", () => {
        expect(fileName("My map - Gold", "png")).toBe("My map - Gold.png");
        expect(fileName('a/b\\c:d*e?f"g<h>i|j', "png")).toBe("a_b_c_d_e_f_g_h_i_j.png");
        expect(fileName("  ..hidden.  ", "zip")).toBe("hidden.zip");
        expect(fileName("\u0001\u0002", "png")).toBe("chart.png");
        expect(fileName("x".repeat(300), "png")).toBe(`${"x".repeat(120)}.png`);
        expect(fileName("2025.11.13 12;13 Øystein", "png")).toBe("2025.11.13 12;13 Øystein.png");
    });
});

describe("chart title", () => {
    const game = dataset(RESOURCES);
    const stat = (id: string) => game.playerStats.find((s) => s.id === id)!;

    it("puts the description under the map name", () => {
        expect(chartTitle(game, stat("mainHeroArmyValue"), "lines")).toEqual({
            text: "Main hero army strength",
            subtext: "SaveGameTester_Resources\nArmy strength of each player's most experienced hero.",
        });
    });

    it("has only the map name for a chart without a description", () => {
        expect(chartTitle(game, stat("gold"), "lines")).toEqual({ text: "Gold", subtext: "SaveGameTester_Resources" });
    });

    it("has only the map name for a game remembered before descriptions", () => {
        const remembered = { ...stat("gold"), description: undefined } as unknown as StatInfo;
        expect(chartTitle(game, remembered, "lines").subtext).toBe("SaveGameTester_Resources");
    });

    it("names the share of the total in the stacked view", () => {
        expect(chartTitle(game, stat("mainHeroArmyValue"), "share").text).toBe("Main hero army strength, share of the total");
    });
});

describe("the Resources chart as an image", () => {
    const full = dataset(RESOURCES);
    const stat = (shown: typeof full, id: string) => shown.playerStats.find((s) => s.id === id)!;

    it("names the ticked resources in the title", () => {
        const shown = withResourcesChart(full, ["wood", "ore"]);
        expect(chartTitleText(stat(shown, "resources"), "lines", ["wood", "ore"])).toBe("Resources: wood, ore");
        expect(chartTitleText(stat(shown, "resources"), "share", ["ore", "wood"])).toBe("Resources: wood, ore, share of the total");
    });

    it("puts the resources title above the map name in the image", () => {
        const shown = withResourcesChart(full, ["wood", "ore"]);
        expect(chartTitle(shown, stat(shown, "resources"), "lines", ["wood", "ore"])).toEqual({
            text: "Resources: wood, ore",
            subtext: "SaveGameTester_Resources",
        });
    });

    it("keeps the other charts' titles", () => {
        expect(chartTitleText(stat(full, "gold"), "lines", ["wood"])).toBe("Gold");
        expect(chartTitleText(stat(full, "gold"), "share", ["wood"])).toBe("Gold, share of the total");
    });

    it("is exported once with all charts, and left out when no resource is ticked", () => {
        const all = exportedStats(withResourcesChart(full, RESOURCE_IDS), RESOURCE_IDS).map((s) => s.id);
        expect(all.filter((id) => id === "resources")).toHaveLength(1);
        expect(all).not.toContain("wood");
        expect(all).toHaveLength(full.playerStats.length - 5);
        const none = exportedStats(withResourcesChart(full, []), []).map((s) => s.id);
        expect(none).not.toContain("resources");
        expect(none).toEqual(all.filter((id) => id !== "resources"));
    });

    it("export all skips Army composition", () => {
        const shown = withArmyComposition(withResourcesChart(full, RESOURCE_IDS));
        expect(shown.playerStats.map((s) => s.id)).toContain(ARMY_COMPOSITION_ID);
        expect(exportedStats(shown, RESOURCE_IDS).map((s) => s.id)).not.toContain(ARMY_COMPOSITION_ID);
    });
});

describe("the artifact charts as images", () => {
    const full = dataset(ARTIFACTS);
    const stat = (shown: typeof full, id: string) => shown.playerStats.find((s) => s.id === id)!;

    it("name the ticked classes in the title", () => {
        const shown = withArtifactCharts(full, ["relic", "major"]);
        expect(chartTitleText(stat(shown, "artifactValue"), "lines", RESOURCE_IDS, ["relic", "major"])).toBe("Artifact value: major, relic");
        expect(chartTitleText(stat(shown, "artifactCount"), "share", RESOURCE_IDS, ["major", "relic"])).toBe(
            "Artifact count: major, relic, share of the total",
        );
        expect(chartTitleText(stat(shown, "bestArtifact"), "lines", RESOURCE_IDS, ["scrolls"])).toBe("Best artifact: spell scrolls");
        expect(chartTitle(shown, stat(shown, "artifactValue"), "lines", RESOURCE_IDS, ["major", "relic"])).toEqual({
            text: "Artifact value: major, relic",
            subtext: "SaveGameTester_artifacts\nCost of the heroes' artifacts; scrolls by spell level.",
        });
        // Other charts keep their titles.
        expect(chartTitleText(stat(shown, "gold"), "lines", RESOURCE_IDS, ["relic"])).toBe("Gold");
    });

    it("are each exported once with the ticked classes, and none of them when no class is ticked", () => {
        const artifactIds = ["artifactValue", "artifactCount", "bestArtifact"];
        const all = exportedStats(withArtifactCharts(full, DEFAULT_ARTIFACT_CLASSES), RESOURCE_IDS, DEFAULT_ARTIFACT_CLASSES).map((s) => s.id);
        expect(all.filter((id) => artifactIds.includes(id))).toEqual(artifactIds);
        expect(all.filter((id) => id.startsWith("artifactValue") || id.startsWith("bestArtifact"))).toHaveLength(2);
        const none = exportedStats(withArtifactCharts(full, []), RESOURCE_IDS, []).map((s) => s.id);
        expect(none.filter((id) => artifactIds.includes(id))).toEqual([]);
        expect(none).toEqual(all.filter((id) => !artifactIds.includes(id)));
    });
});
