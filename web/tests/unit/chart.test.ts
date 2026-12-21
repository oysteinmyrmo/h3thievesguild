import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
    CHANGE_MARKED_STATS,
    ELIMINATED_SERIES,
    MISSING_SERIES,
    dayShares,
    labelChanges,
    statChartOption,
    unitOf,
    playerIcon,
    playerLabel,
    tooltipHtml,
    valueWithLabel,
    type ChartSettings,
} from "../../src/lib/chart";
import type { PlayerSeries } from "../../src/lib/wasm/pkg/h3wasm";
import { RESOURCE_IDS, resourceIcon, withResourcesChart } from "../../src/lib/resources";
import { DEFAULT_ARTIFACT_CLASSES, withArtifactCharts, type ArtifactClass } from "../../src/lib/artifacts";
import { ARTIFACTS, CREATURES, MAP_VISIBILITY, RESOURCES, dataset } from "./saves";

const theme = { text: "#111", muted: "#666", gridLine: "#ddd", missing: "rgba(0,0,0,0.1)", tooltipBackground: "#fff" };
// Month-week-day labels, so the tests can tell days apart from counts.
const detail: ChartSettings = { compact: false, hidden: new Set(), names: {}, theme, xAxis: "date", chartType: "lines" };
const compact: ChartSettings = { compact: true, hidden: new Set(), names: {}, theme, xAxis: "date", chartType: "lines" };
const share: ChartSettings = { ...detail, chartType: "share" };

type Marker = {
    xAxis: string;
    lineStyle: { color: string };
    label: { formatter: () => string; align: string; color: string; offset: number[] };
};

type Series = {
    id?: string;
    name: string;
    data: (number | null)[];
    color?: string;
    showSymbol?: boolean;
    stack?: string;
    emphasis?: { focus?: string };
    areaStyle?: object;
    markLine?: { data: Marker[]; label: { show: boolean } };
    markArea?: { data: { xAxis: string }[][] };
};

/** A player's row in the Gold tooltip: the gold picture, then the value. */
function goldRow(player: string, shown: string): string {
    const gold = `<img class="tooltip-icon" src="assets/resources/gold.webp" alt="" width="32" height="32">`;
    return `${player}:</span><span>${gold}</span><span>${shown}</span>`;
}

/** A player's row in a tooltip with pictures, for a player without a value: no picture. */
function emptyRow(player: string, shown: string): string {
    return `${player}:</span><span></span><span>${shown}</span>`;
}

function series(option: ReturnType<typeof statChartOption>): Series[] {
    return option.series as Series[];
}

describe("statChartOption", () => {
    const full = dataset(RESOURCES);

    it("has one line per player in the player's colour, on a 1-2-3 axis", () => {
        const option = statChartOption(full, "gold", detail);
        expect(option.xAxis.data).toEqual(["1-1-1", "1-1-2", "1-1-3"]);
        const lines = series(option).filter((s) => s.id !== undefined);
        expect(lines.map((s) => s.id)).toEqual(["red", "blue", "tan", "green", "orange", "purple", "teal", "pink"]);
        expect(lines[0]!.color).toBe("#f80000");
        // Gold from info.txt, with teal's estates correction on day 3.
        expect(lines.find((s) => s.id === "teal")!.data).toEqual([2500, 5950, 6200]);
        // The legend shows the players' names; the series are named by colour ID.
        expect(option.legend.data).toEqual(lines.map((s) => s.id));
        expect(lines.map((s) => s.name)).toEqual(lines.map((s) => s.id));
        expect(option.legend.data.map(option.legend.formatter)).toEqual([
            "Red", "Blue", "Tan", "Green", "Orange", "Purple", "Teal", "Pink",
        ]);
    });

    it("drops a player to 0 on the day they are out of the game and marks the elimination", () => {
        const lines = series(statChartOption(full, "gold", detail));
        expect(lines.find((s) => s.id === "blue")!.data).toEqual([3400, 6700, 0]);
        // Blue, tan and orange are out on day 3: a line each, in the player's colour.
        const eliminated = lines.find((s) => s.name === ELIMINATED_SERIES)!;
        const markers = eliminated.markLine!.data;
        expect(markers.map((d) => [d.xAxis, d.label.formatter()])).toEqual([
            ["1-1-3", "Blue out"],
            ["1-1-3", "Tan out"],
            ["1-1-3", "Orange out"],
        ]);
        const colours = ["blue", "tan", "orange"].map((id) => full.players.find((p) => p.id === id)!.color);
        expect(markers.map((d) => d.lineStyle.color)).toEqual(colours);
        expect(markers.map((d) => d.label.color)).toEqual(colours);
        // Out on the same day, so the labels are stacked rather than drawn over each other.
        expect(markers.map((d) => d.label.offset)).toEqual([[0, 0], [0, 16], [0, 32]]);
        expect(eliminated.markLine?.label.show).toBe(true);
        // Day 3 is the last day, so the labels run leftwards, into the chart.
        expect(markers.map((d) => d.label.align)).toEqual(["right", "right", "right"]);
        expect(lines).toHaveLength(9);
    });

    it("only names shown players as eliminated, and leaves the marker out when none is", () => {
        const some = series(statChartOption(full, "gold", { ...detail, hidden: new Set(["tan"]) }));
        const markers = some.find((s) => s.name === ELIMINATED_SERIES)!.markLine!.data;
        expect(markers.map((d) => d.label.formatter())).toEqual(["Blue out", "Orange out"]);
        expect(markers.map((d) => d.label.offset)).toEqual([[0, 0], [0, 16]]);
        const none = series(statChartOption(full, "gold", { ...detail, hidden: new Set(["blue", "tan", "orange"]) }));
        expect(none.find((s) => s.name === ELIMINATED_SERIES)).toBeUndefined();
    });

    it("hides players the user turned off", () => {
        const option = statChartOption(full, "gold", { ...detail, hidden: new Set(["red", "pink"]) });
        expect(series(option).map((s) => s.id)).not.toContain("red");
        expect(series(option).filter((s) => s.id !== undefined)).toHaveLength(6);
        expect(option.legend.data).not.toContain("pink");
    });

    it("is simpler in the overview grid", () => {
        const option = statChartOption(full, "gold", compact);
        expect(option.legend.show).toBe(false);
        expect(option.dataZoom).toEqual([]);
        expect(series(option).find((s) => s.name === ELIMINATED_SERIES)!.markLine?.label.show).toBe(false);
        // Points stay visible, so a value with missing days on both sides still shows.
        expect(series(option).find((s) => s.id === "red")!.showSymbol).toBe(true);
    });

    it("shades days without a save, between the saved days around them", () => {
        const gap = dataset([RESOURCES[0]!, RESOURCES[2]!]);
        const lines = series(statChartOption(gap, "gold", detail));
        const shade = lines.find((s) => s.name === MISSING_SERIES)!;
        expect(shade.markArea?.data).toEqual([[{ xAxis: "1-1-1" }, { xAxis: "1-1-3" }]]);
        expect(lines.find((s) => s.id === "red")!.data).toEqual([2500, null, 10700]);
        expect(series(statChartOption(full, "gold", detail)).find((s) => s.name === MISSING_SERIES)).toBeUndefined();
    });

    it("stacks the labels of eliminations on nearby days, but not of those far apart", () => {
        // A 63-day game, as if blue, tan and orange were out on days 10, 13 and 40.
        const days = Array.from({ length: 63 }, (_, i) => ({ ...full.days[0]!, day: i + 1, label: `d${i + 1}` }));
        const out: Record<string, number> = { blue: 10, tan: 13, orange: 40 };
        const players = full.players.map((p) => ({ ...p, eliminatedDay: out[p.id] ?? null }));
        const option = statChartOption({ ...full, days, players }, "gold", detail);
        const markers = series(option).find((s) => s.name === ELIMINATED_SERIES)!.markLine!.data;
        expect(markers.map((d) => [d.xAxis, d.label.offset])).toEqual([
            ["d10", [0, 0]],
            ["d13", [0, 16]],
            ["d40", [0, 0]],
        ]);
    });

    it("numbers the days on the x-axis by default, everywhere a day is placed", () => {
        const byNumber = { ...detail, xAxis: "day" as const };
        const option = statChartOption(full, "gold", byNumber);
        expect(option.xAxis.data).toEqual(["1", "2", "3"]);
        const eliminated = series(option).find((s) => s.name === ELIMINATED_SERIES)!;
        expect(eliminated.markLine?.data.map((d) => d.xAxis)).toEqual(["3", "3", "3"]);
        const gap = dataset([RESOURCES[0]!, RESOURCES[2]!]);
        const shade = series(statChartOption(gap, "gold", byNumber)).find((s) => s.name === MISSING_SERIES)!;
        expect(shade.markArea?.data).toEqual([[{ xAxis: "1" }, { xAxis: "3" }]]);
    });

    it("has a title, and no zoom bar or animation, when drawn as an image", () => {
        const long = dataset(RESOURCES);
        const days = Array.from({ length: 40 }, (_, i) => ({ ...long.days[0]!, day: i + 1, label: `d${i + 1}` }));
        const many = { ...long, days };
        expect(statChartOption(many, "gold", detail).dataZoom).toHaveLength(2);
        const option = statChartOption(many, "gold", { ...detail, title: { text: "Gold", subtext: "My map" } });
        expect(option.title).toMatchObject({ text: "Gold", subtext: "My map" });
        expect(option.dataZoom).toEqual([]);
        expect(option.animation).toBe(false);
        // The legend and the plot move down to make room for the title.
        expect(option.legend.top).toBeGreaterThan(0);
        expect((option.grid as { top: number }).top).toBeGreaterThan(statChartOption(many, "gold", detail).grid.top);
        expect(statChartOption(many, "gold", detail).title).toEqual({ show: false });
    });

    it("makes room for a description under the map name in an image's title", () => {
        const one = statChartOption(full, "gold", { ...detail, title: { text: "Gold", subtext: "My map" } });
        const two = statChartOption(full, "gold", { ...detail, title: { text: "Gold", subtext: "My map\nWhat it shows." } });
        // Lines far enough apart to read, and the legend and plot move down by one such line.
        const lineHeight = (two.title as { subtextStyle: { lineHeight: number } }).subtextStyle.lineHeight;
        expect(lineHeight).toBeGreaterThanOrEqual(16);
        expect(two.legend.top - one.legend.top).toBe(lineHeight);
        expect((two.grid as { top: number }).top - (one.grid as { top: number }).top).toBe(lineHeight);
    });

    it("does not fade the other players when one is hovered, in either view", () => {
        for (const settings of [detail, share]) {
            const lines = series(statChartOption(full, "gold", settings)).filter((s) => s.id !== undefined);
            expect(lines.every((s) => s.emphasis?.focus === "none")).toBe(true);
        }
    });

    it("uses whole numbers on the value axis", () => {
        expect(statChartOption(full, "heroes", detail).yAxis.minInterval).toBe(1);
    });

    it("shows the players' names in the legend and elimination line", () => {
        const names = { blue: "Bob {b} <i>", orange: "Bob {b} <i>", red: "Ålesund" };
        const option = statChartOption(full, "gold", { ...detail, names });
        expect(option.legend.data.map(option.legend.formatter)).toEqual([
            "Ålesund", "Bob {b} <i>", "Tan", "Green", "Bob {b} <i>", "Purple", "Teal", "Pink",
        ]);
        // Two players with the same name are still two series.
        expect(new Set(series(option).map((s) => s.name)).size).toBe(series(option).length);
        const eliminated = series(option).find((s) => s.name === ELIMINATED_SERIES)!;
        expect(eliminated.markLine?.data.map((d) => d.label.formatter())).toEqual(["Bob {b} <i> out", "Tan out", "Bob {b} <i> out"]);
    });

    it("uses the colour's name for a player named only with spaces", () => {
        const option = statChartOption(full, "gold", { ...detail, names: { red: "   " } });
        expect(option.legend.formatter("red")).toBe("Red");
    });

    it("gives every player an empty row for an unknown statistic", () => {
        const lines = series(statChartOption(full, "nonsense", detail));
        expect(lines[0]!.data).toEqual([null, null, null]);
    });
});

describe("the stacked share view", () => {
    const full = dataset(RESOURCES);
    const lines = (settings: ChartSettings, data = full) => series(statChartOption(data, "gold", settings)).filter((s) => s.id !== undefined);
    const sum = (values: (number | null)[]) => values.reduce<number>((total, v) => total + (v ?? 0), 0);

    it("stacks each player's share of the total, adding up to 100% every day", () => {
        const stacked = lines(share);
        expect(stacked).toHaveLength(8);
        expect(stacked.every((s) => s.stack === "share" && s.areaStyle !== undefined)).toBe(true);
        for (let day = 0; day < 3; day++) {
            expect(sum(stacked.map((s) => s.data[day]!))).toBeCloseTo(100, 9);
        }
        // Each share is the player's gold over the total gold that day.
        const gold = full.players.map((p) => p.values.gold!);
        for (const [i, s] of stacked.entries()) {
            const total = sum(gold.map((row) => row[0]!));
            expect(s.data[0]).toBeCloseTo((gold[i]![0]! / total) * 100, 9);
        }
        // Blue is out on day 3: no gold, so no share.
        expect(stacked.find((s) => s.id === "blue")!.data[2]).toBe(0);
    });

    it("shows a 0-100% axis and keeps the lines view as it was", () => {
        const option = statChartOption(full, "gold", share);
        expect(option.yAxis).toMatchObject({ min: 0, max: 100 });
        expect((option.yAxis.axisLabel.formatter as (v: number) => string)(50)).toBe("50%");
        const plain = lines(detail);
        expect(plain.every((s) => s.stack === undefined && s.areaStyle === undefined)).toBe(true);
        expect(plain.find((s) => s.id === "teal")!.data).toEqual([2500, 5950, 6200]);
    });

    it("leaves out hidden players from the total", () => {
        const two = lines({ ...share, hidden: new Set(["tan", "green", "orange", "purple", "teal", "pink"]) });
        const [red, blue] = full.players.map((p) => p.values.gold!);
        expect(two.map((s) => s.id)).toEqual(["red", "blue"]);
        expect(two[0]!.data[0]).toBeCloseTo((red![0]! / (red![0]! + blue![0]!)) * 100, 9);
        expect(sum(two.map((s) => s.data[0]!))).toBeCloseTo(100, 9);
        // On day 3 blue is out, so red has it all.
        expect(two[0]!.data[2]).toBe(100);
    });

    it("has no shares on a day without a save or with a total of 0", () => {
        const gap = dataset([RESOURCES[0]!, RESOURCES[2]!]);
        expect(lines(share, gap).every((s) => s.data[1] === null)).toBe(true);
        expect(dayShares(gap, gap.players, "gold", 1).every((v) => v === null)).toBe(true);
        // A statistic no player has any of: nothing to divide.
        expect(dayShares(full, full.players, "nonsense", 0).every((v) => v === null)).toBe(true);
        expect(dayShares(full, full.players, "gold", 99).every((v) => v === null)).toBe(true);
    });

    it("shows each player's share and value in the tooltip", () => {
        const two = full.players.slice(0, 2);
        const html = tooltipHtml(full, "gold", 0, two, {}, true);
        // Red 2,500 and blue 3,400 gold on day 1.
        expect(html).toContain(goldRow("Red", "<strong>42.4%</strong> (2,500)"));
        expect(html).toContain(goldRow("Blue", "<strong>57.6%</strong> (3,400)"));
        const gap = dataset([RESOURCES[0]!, RESOURCES[2]!]);
        expect(tooltipHtml(gap, "gold", 1, gap.players, {}, true)).toContain(emptyRow("Red", "<strong>—</strong>"));
        // Out of the game on day 3, blue has no gold that day and no share.
        expect(tooltipHtml(full, "gold", 2, full.players, {}, true)).toContain(goldRow("Blue", "<strong>0.0%</strong> (0)"));
        // After that day a player has no value at all: no share, and the others still make 100%.
        const after = {
            ...full,
            players: full.players.map((p) => (p.id === "tan" ? { ...p, values: { ...p.values, gold: [2500, 3100, null] } } : p)),
        };
        expect(tooltipHtml(after, "gold", 2, after.players, {}, true)).toContain(emptyRow("Tan", "<strong>—</strong>"));
        expect(sum(dayShares(after, after.players, "gold", 2))).toBeCloseTo(100, 9);
    });
});

describe("percentages", () => {
    const map = dataset(MAP_VISIBILITY);

    it("are drawn on a percent axis, not limited to whole numbers", () => {
        const option = statChartOption(map, "mapExplored", detail);
        expect(option.yAxis).toMatchObject({ min: 0 });
        expect((option.yAxis as { minInterval?: number }).minInterval).toBeUndefined();
        expect((option.yAxis.axisLabel.formatter as (v: number) => string)(12.5)).toBe("12.5%");
        const red = series(option).find((s) => s.id === "red")!;
        expect(red.data.map((v) => v!.toFixed(4))).toEqual(["3.7423", "5.2855", "6.8287"]);
        // Counts keep their whole-number axis.
        expect(statChartOption(map, "gold", detail).yAxis.minInterval).toBe(1);
        expect(unitOf(map, "mapExplored")).toBe("percent");
        expect(unitOf(map, "gold")).toBe("count");
        expect(unitOf(map, "nonsense")).toBe("count");
    });

    it("show with a percent sign in the tooltip", () => {
        const html = tooltipHtml(map, "mapExplored", 0, map.players);
        expect(html).toContain("Red: <strong>3.7%</strong>");
        expect(html).toContain("Orange: <strong>22.3%</strong>");
    });
});

describe("tooltipHtml", () => {
    const full = dataset(RESOURCES);

    it("shows the full date, the file and each player's value", () => {
        const html = tooltipHtml(full, "gold", 2, full.players.slice(0, 2));
        expect(html).toContain("Day 3: Month 1, Week 1, Day 3");
        expect(html).toContain("[hotseat] 113.GM5");
        expect(html).toContain(goldRow("Red", "<strong>10,700</strong>"));
        // Out of the game that day.
        expect(html).toContain(goldRow("Blue", "<strong>0</strong>"));
    });

    it("says when a day has no save", () => {
        const gap = dataset([RESOURCES[0]!, RESOURCES[2]!]);
        const html = tooltipHtml(gap, "gold", 1, gap.players);
        expect(html).toContain("No save for this day");
        expect(html).toContain(emptyRow("Red", "<strong>—</strong>"));
    });

    it("shows players' names, escaped", () => {
        const html = tooltipHtml(full, "gold", 0, full.players.slice(0, 2), { red: "<b>Ann</b> & {a}" });
        expect(html).toContain(goldRow("&lt;b&gt;Ann&lt;/b&gt; &amp; {a}", "<strong>2,500</strong>"));
        expect(html).toContain(goldRow("Blue", "<strong>3,400</strong>"));
    });

    it("escapes file names", () => {
        const named = dataset([{ ...RESOURCES[0]!, name: "<img src=x onerror=alert(1)>.GM8" }]);
        const html = tooltipHtml(named, "gold", 0, named.players);
        expect(html).not.toContain("<img src=x");
        expect(html).toContain("&lt;img src=x onerror=alert(1)&gt;.GM8");
    });

    it("is empty for a day out of range", () => {
        expect(tooltipHtml(full, "gold", 99, full.players)).toBe("");
    });
});

describe("labels", () => {
    const creatures = dataset(CREATURES);
    const img = (name: string) => `<img class="tooltip-icon" src="assets/creatures/${name}.png" alt="" width="32" height="32">`;

    const small = (value: string) => `<span class="tooltip-small">${value}</span>`;
    /** A row of the grid: the player, the picture, and the name with the value. */
    const row = (player: string, picture: string, shown: string) => `${player}:</span><span>${picture}</span><span>${shown}</span>`;

    it("show the best creature's picture, then its name, then its AI value in small text", () => {
        const html = tooltipHtml(creatures, "bestCreature", 0, creatures.players);
        expect(html).toContain('<div class="tooltip-grid tooltip-pictures">');
        expect(html).toContain(row("Red", img("ArchAngel"), `<strong>Archangel</strong> ${small("8,776")}`));
        expect(html).toContain(row("Purple", img("BlackDragon"), `<strong>Black Dragon</strong> ${small("8,721")}`));
        expect(html).toContain(row("Pink", img("AzureDragon"), `<strong>Azure Dragon</strong> ${small("78,845")}`));
        // Other statistics have no labels or pictures.
        const army = tooltipHtml(creatures, "armyStrength", 0, creatures.players);
        expect(army).not.toContain("<img");
        expect(army).not.toContain("tooltip-grid");
        expect(army).toContain("Red: <strong>");
    });

    it("follow the share in the stacked shares tooltip, which is the one in bold", () => {
        const html = tooltipHtml(creatures, "bestCreature", 1, creatures.players, {}, true);
        expect(html).toMatch(
            /Red:<\/span><span><img [^>]*ArchAngel\.png[^>]*><\/span><span><strong>[\d.]+%<\/strong> Archangel <span class="tooltip-small">8,776<\/span><\/span>/,
        );
    });

    it("are left out on days without one, and in games remembered from before labels", () => {
        const red = creatures.players[0]!;
        expect(playerLabel(red, "bestCreature", 0)).toBe("Archangel");
        expect(playerIcon(red, "bestCreature", 0)).toBe("assets/creatures/ArchAngel.png");
        expect(playerLabel(red, "bestCreature", 5)).toBeNull();
        expect(playerIcon(red, "bestCreature", 5)).toBeNull();
        expect(playerLabel(red, "gold", 0)).toBeNull();
        expect(playerIcon(red, "gold", 0)).toBeNull();
        const old = { ...creatures, players: creatures.players.map(({ labels: _, icons: __, ...p }) => p as typeof red) };
        expect(playerLabel(old.players[0]!, "bestCreature", 0)).toBeNull();
        expect(tooltipHtml(old, "bestCreature", 0, old.players)).toContain("Red: <strong>8,776</strong><br>");
        // Remembered with names but before pictures: the name and value without a picture.
        const named = creatures.players.map(({ icons: _, ...p }) => p as typeof red);
        expect(tooltipHtml(creatures, "bestCreature", 0, named)).toContain(
            row("Red", "", `<strong>Archangel</strong> ${small("8,776")}`),
        );
        // A player without a name that day among players with one: the value, in the grid.
        const some = creatures.players.map((p, i) => (i === 0 ? p : { ...p, labels: {}, icons: {} }));
        const mixed = tooltipHtml(creatures, "bestCreature", 0, some);
        expect(mixed).toContain(row("Red", img("ArchAngel"), `<strong>Archangel</strong> ${small("8,776")}`));
        expect(mixed).toContain(row("Blue", "", "<strong>8,613</strong>"));
        // A day without a name, such as one without creatures.
        const none = creatures.players.map((p) => ({ ...p, labels: { bestCreature: [null, null] } }));
        expect(tooltipHtml(creatures, "bestCreature", 0, none)).toContain("Red: <strong>8,776</strong><br>");
    });

    it("are escaped as HTML, and pictures are only taken from the assets folder", () => {
        const odd = creatures.players.map((p) => ({ ...p, labels: { bestCreature: ["<b>&", null] } }));
        expect(tooltipHtml(creatures, "bestCreature", 0, odd)).toContain("<strong>&lt;b&gt;&amp;</strong>");
        const red = creatures.players[0]!;
        const hostile = ['x" onerror="alert(1)', "../secret", "https://example.com/x", "/abs", "a//b", ""];
        const withExtensions = ["../x.gif", 'x.gif" onerror="alert(1)', "a.gif.png", "x.exe", "x.", ".gif"];
        for (const icon of [...hostile, ...withExtensions]) {
            expect(playerIcon({ ...red, icons: { bestCreature: [icon] } }, "bestCreature", 0), icon).toBeNull();
        }
    });

    it("use the picture's own extension when it has one", () => {
        const red = creatures.players[0]!;
        const icon = (name: string) => playerIcon({ ...red, icons: { bestArtifactMajor: [name] } }, "bestArtifactMajor", 0);
        expect(icon("artifacts/CapeOfVelocity.gif")).toBe("assets/artifacts/CapeOfVelocity.gif");
        expect(icon("artifacts/SpellScroll.webp")).toBe("assets/artifacts/SpellScroll.webp");
        expect(icon("resources/wood.png")).toBe("assets/resources/wood.png");
        // Creatures, and games remembered before, have names without one.
        expect(icon("creatures/BlackDragon")).toBe("assets/creatures/BlackDragon.png");
    });

    it("go in parentheses after a value in the table", () => {
        expect(valueWithLabel("8,776", "Archangel")).toBe("8,776 (Archangel)");
        expect(valueWithLabel("—", null)).toBe("—");
    });

    it("name pictures that are in the site, for every creature in the test saves", () => {
        const assets = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "public");
        const icons = creatures.players.flatMap((p) => p.icons.bestCreature ?? []).filter((i) => i !== null);
        expect(icons.length).toBeGreaterThan(0);
        for (const icon of icons) {
            const path = playerIcon({ ...creatures.players[0]!, icons: { bestCreature: [icon] } }, "bestCreature", 0)!;
            expect(existsSync(join(assets, path)), path).toBe(true);
        }
    });

    it("name pictures that are in the site, for every artifact in the test saves", () => {
        const assets = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "public");
        const artifacts = dataset(ARTIFACTS);
        const best = Object.keys(artifacts.players[0]!.icons).filter((id) => id.startsWith("bestArtifact"));
        expect(best).toHaveLength(6);
        const icons = new Set(
            artifacts.players.flatMap((p) => best.flatMap((id) => p.icons[id] ?? [])).filter((i) => i !== null),
        );
        // Every class has a picture in these saves, the scroll among them.
        expect(icons).toContain("artifacts/SpellScroll.webp");
        expect(icons.size).toBeGreaterThan(20);
        for (const icon of icons) {
            const path = playerIcon({ ...artifacts.players[0]!, icons: { x: [icon] } }, "x", 0);
            expect(path, icon).not.toBeNull();
            expect(existsSync(join(assets, path!)), path!).toBe(true);
        }
    });
});

describe("main hero changes", () => {
    const base = dataset(RESOURCES);
    // Day 4 (index 3) has no save, and on day 7 (index 6) the player has no heroes.
    const labels = [null, "Cuthbert", "Cuthbert", null, "Sanya", "Sanya", null, "Cuthbert"];
    const values = [null, 10, 20, null, 30, 30, 0, 40];
    const player: PlayerSeries = {
        ...base.players[0]!,
        eliminatedDay: null,
        values: { mainHeroArmyValue: values, gold: values },
        labels: { mainHeroArmyValue: labels },
        icons: { mainHeroArmyValue: labels.map(() => null) },
    };
    const steady: PlayerSeries = { ...player, labels: { mainHeroArmyValue: ["Sanya", "Sanya", null, null, "Sanya", null, "Sanya", "Sanya"] } };
    const days = labels.map((_, i) => ({ ...base.days[0]!, day: i + 1, label: `1-1-${i + 1}`, file: i === 3 ? null : `${i + 1}.GM3` }));
    const game = { ...base, days, players: [player] };
    const data = (option: ReturnType<typeof statChartOption>) => (option.series as { id?: string; data: unknown[] }[]).find((s) => s.id === player.id)!.data;

    it("marks each day the main hero differs from the last named hero", () => {
        expect(labelChanges(player, "mainHeroArmyValue")).toEqual([4, 7]);
    });

    it("marks nothing for a player whose main hero never changes", () => {
        expect(labelChanges(steady, "mainHeroArmyValue")).toEqual([]);
    });

    it("has no labels to compare in games remembered before labels", () => {
        expect(labelChanges({ ...player, labels: undefined } as unknown as PlayerSeries, "mainHeroArmyValue")).toEqual([]);
        expect(labelChanges(player, "gold")).toEqual([]);
    });

    it("is only for Main hero army strength", () => {
        expect([...CHANGE_MARKED_STATS]).toEqual(["mainHeroArmyValue"]);
    });

    it("draws a diamond on each change in the lines view, and plain points elsewhere", () => {
        const points = data(statChartOption(game, "mainHeroArmyValue", detail));
        expect(points[4]).toMatchObject({ value: 30, symbol: "diamond" });
        expect(points[7]).toMatchObject({ value: 40, symbol: "diamond" });
        expect(points.filter((_, i) => i !== 4 && i !== 7)).toEqual([null, 10, 20, null, 30, 0]);
        // Larger than the plain points, in the overview grid too.
        const small = data(statChartOption(game, "mainHeroArmyValue", compact));
        expect((small[4] as { symbolSize: number }).symbolSize).toBeGreaterThan(3);
        expect((points[4] as { symbolSize: number }).symbolSize).toBeGreaterThan(6);
    });

    it("draws no marks in the stacked view or for other statistics", () => {
        const isObject = (v: unknown) => typeof v === "object" && v !== null;
        expect(data(statChartOption(game, "mainHeroArmyValue", share)).some(isObject)).toBe(false);
        expect(data(statChartOption(game, "gold", detail)).some(isObject)).toBe(false);
    });
});

describe("resource pictures", () => {
    const full = dataset(RESOURCES);
    const img = (id: string, alt = "") =>
        `<img class="tooltip-icon" src="assets/resources/${id}.webp" alt="${alt}" width="32" height="32">`;
    /** A resource's picture and a player's count of it, side by side. */
    const item = (id: string, name: string, count: string) => `<span>${img(id, name)}</span><span>${count}</span>`;
    /** A player's line in the Resources tooltip: name, total, then the resources. */
    const line = (player: string, total: string, items: string[]) => `${player}:</span><span>${total}</span>${items.join("")}`;

    it("puts each player on one line: the total, then the ticked resources in game order, with pictures", () => {
        const shown = withResourcesChart(full, ["ore", "wood"]);
        const html = tooltipHtml(shown, "resources", 1, shown.players, {}, false, ["ore", "wood"]);
        // Red on day 2: wood 15, ore 16, total 31; blue: no wood, 23 ore.
        expect(html).toContain(line("Red", "<strong>31</strong>", [item("wood", "Wood", "15"), item("ore", "Ore", "16")]) + "<span>");
        expect(html).toContain(line("Blue", "<strong>23</strong>", [item("wood", "Wood", "0"), item("ore", "Ore", "23")]));
        // A grid with a column for the name and the total, then a picture and a count per resource,
        // so the pictures line up from player to player.
        expect(html).toContain(
            `<div class="tooltip-grid tooltip-resources tooltip-pictures" style="grid-template-columns: auto auto repeat(2, 32px auto)">`,
        );
        // One line per player: eight names, sixteen pictures, nothing for the resources not ticked.
        expect(html.match(/tooltip-marker/g)).toHaveLength(8);
        expect(html.match(/tooltip-icon/g)).toHaveLength(16);
        for (const id of ["mercury", "sulfur", "crystal", "gems"]) {
            expect(html).not.toContain(`${id}.webp`);
        }
    });

    it("lists every resource when no choice is given", () => {
        const shown = withResourcesChart(full, RESOURCE_IDS);
        const html = tooltipHtml(shown, "resources", 1, shown.players.slice(0, 1));
        expect(html).toContain(
            line("Red", "<strong>58</strong>", [
                item("wood", "Wood", "15"),
                item("mercury", "Mercury", "17"),
                item("ore", "Ore", "16"),
                item("sulfur", "Sulfur", "5"),
                item("crystal", "Crystal", "5"),
                item("gems", "Gems", "0"),
            ]),
        );
        expect(html).toContain("repeat(6, 32px auto)");
    });

    it("shows 0 for a ticked resource a player has none of", () => {
        const shown = withResourcesChart(full, ["wood", "mercury"]);
        const html = tooltipHtml(shown, "resources", 1, [shown.players[1]!], {}, false, ["wood", "mercury"]);
        // Blue on day 2: no wood, 12 mercury.
        expect(html).toContain(line("Blue", "<strong>12</strong>", [item("wood", "Wood", "0"), item("mercury", "Mercury", "12")]));
    });

    it("lists only the visible players", () => {
        const shown = withResourcesChart(full, RESOURCE_IDS);
        const visible = shown.players.filter((p) => p.id !== "blue");
        const html = tooltipHtml(shown, "resources", 1, visible);
        expect(html).not.toContain("Blue:");
        expect(html.match(/tooltip-marker/g)).toHaveLength(7);
        expect(html.match(/tooltip-icon/g)).toHaveLength(7 * 6);
    });

    it("shows the zeros on the day a player is out, and nothing after", () => {
        const shown = withResourcesChart(full, ["wood"]);
        // Blue is out on day 3: 0 of everything that day.
        const day = tooltipHtml(shown, "resources", 2, shown.players.slice(0, 2), {}, false, ["wood"]);
        expect(day).toContain(line("Blue", "<strong>0</strong>", [item("wood", "Wood", "0")]));
        // After that day blue has no value: no resources, and empty cells keep the grid in line.
        const out = { ...shown, players: shown.players.map((p) => (p.id === "blue" ? { ...p, values: { ...p.values, resources: [5, 54, null] } } : p)) };
        const after = tooltipHtml(out, "resources", 2, out.players.slice(0, 2), {}, false, ["wood"]);
        expect(after).toContain(line("Red", "<strong>19</strong>", [item("wood", "Wood", "19")]));
        expect(after).toContain(line("Blue", "<strong>—</strong>", ["<span></span><span></span>"]) + "</div>");
        expect(after.match(/tooltip-icon/g)).toHaveLength(1);
    });

    it("shows no resources on a day without a save", () => {
        const gap = withResourcesChart(dataset([RESOURCES[0]!, RESOURCES[2]!]), RESOURCE_IDS);
        const html = tooltipHtml(gap, "resources", 1, gap.players);
        expect(html).toContain("Red:</span><span><strong>—</strong></span>");
        expect(html).not.toContain("tooltip-icon");
        // No columns for resources, so that CSS does not drop a repeat of 0 and fall back.
        expect(html).toContain(`style="grid-template-columns: auto auto"`);
    });

    it("shows shares of the sum in the stacked view, with a dash for a player who is out", () => {
        const shown = withResourcesChart(full, ["wood", "ore"]);
        const two = shown.players.slice(0, 2);
        // Day 2: red 15 + 16 = 31, blue 0 + 23 = 23, of 54.
        const html = tooltipHtml(shown, "resources", 1, two, {}, true, ["wood", "ore"]);
        expect(html).toContain(line("Red", "<strong>57.4%</strong> (31)", [item("wood", "Wood", "15"), item("ore", "Ore", "16")]));
        expect(html).toContain(line("Blue", "<strong>42.6%</strong> (23)", [item("wood", "Wood", "0"), item("ore", "Ore", "23")]));
        const out = { ...shown, players: shown.players.map((p) => (p.id === "blue" ? { ...p, values: { ...p.values, resources: [5, 23, null] } } : p)) };
        const after = tooltipHtml(out, "resources", 2, out.players.slice(0, 2), {}, true, ["wood", "ore"]);
        expect(after).toContain("Red:</span><span><strong>100.0%</strong> (40)</span>");
        expect(after).toContain("Blue:</span><span><strong>—</strong></span><span></span>");
    });

    it("passes the ticked resources from the chart settings to the tooltip", () => {
        const shown = withResourcesChart(full, ["gems"]);
        const option = statChartOption(shown, "resources", { ...detail, resources: ["gems"] });
        const html = (option.tooltip.formatter as (p: { dataIndex: number }[]) => string)([{ dataIndex: 1 }]);
        expect(html).toContain("gems.webp");
        expect(html).not.toContain("wood.webp");
    });

    it("shows the gold picture with each player's gold", () => {
        const html = tooltipHtml(full, "gold", 0, full.players);
        expect(html.match(/assets\/resources\/gold\.webp/g)).toHaveLength(8);
        expect(html).toContain(`Red:</span><span>${img("gold")}</span><span><strong>2,500</strong></span>`);
        expect(html).not.toContain("tooltip-resources");
    });

    // Rows with a picture are taller than rows without, so a tooltip with pictures gives every
    // row the picture's height: the rows keep their places from day to day as players go out.
    it("give every row of the tooltip the same height, also a player out with no picture", () => {
        // Day 3: Blue is out of the game and has no gold picture.
        const gold = tooltipHtml(full, "gold", 2, full.players.slice(0, 2));
        expect(gold).toContain('<div class="tooltip-grid tooltip-pictures">');
        const shown = withResourcesChart(full, ["wood"]);
        const out = { ...shown, players: shown.players.map((p) => (p.id === "blue" ? { ...p, values: { ...p.values, resources: [5, 23, null] } } : p)) };
        const resources = tooltipHtml(out, "resources", 2, out.players.slice(0, 2), {}, false, ["wood"]);
        expect(resources).toContain('class="tooltip-grid tooltip-resources tooltip-pictures"');
    });

    it("leave text-only rows at the height of the text", () => {
        // Hero names have no pictures; nor does Resources with no resource ticked.
        const named = full.players.map((p) => ({ ...p, labels: { armyStrength: p.values.gold!.map(() => "Sanya") }, icons: {} }));
        const heroes = { ...full, players: named };
        expect(tooltipHtml(heroes, "armyStrength", 0, heroes.players)).not.toContain("tooltip-pictures");
        const shown = withResourcesChart(full, []);
        expect(tooltipHtml(shown, "resources", 1, shown.players, {}, false, [])).not.toContain("tooltip-pictures");
    });

    it("are all in the site", () => {
        const assets = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "public");
        for (const id of ["gold", ...RESOURCE_IDS] as const) {
            expect(existsSync(join(assets, resourceIcon(id))), id).toBe(true);
        }
    });

    // Moving pictures in every tooltip line were distracting. A still WebP holds a single image
    // chunk; an animated one has a VP8X header followed by ANIM and ANMF chunks.
    it("are all still", () => {
        const assets = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "public");
        for (const id of ["gold", ...RESOURCE_IDS] as const) {
            const bytes = readFileSync(join(assets, resourceIcon(id)));
            expect(bytes.toString("latin1", 8, 12), id).toBe("WEBP");
            expect(bytes.toString("latin1", 12, 16), id).toMatch(/^VP8[ L]$/);
        }
    });
});

describe("artifact tooltips", () => {
    const full = dataset(ARTIFACTS);
    const shownWith = (ticked: readonly ArtifactClass[]) => withArtifactCharts(full, ticked);
    const players = (shown: ReturnType<typeof shownWith>) => shown.players.slice(0, 2);
    const marker = (shown: ReturnType<typeof shownWith>, i: number) =>
        `<span class="tooltip-marker" style="background:${shown.players[i]!.color}"></span>`;

    // Red on day 2 (index 1), from test_data/artifacts/info.txt: treasure 5,000 in 1, minor
    // 14,000 in 3, major 66,000 in 12, relic 6,000 in 1, combination 132,500 in 9, no scrolls.
    it("break the value down by the ticked classes the player has", () => {
        const shown = shownWith(["major", "relic"]);
        const html = tooltipHtml(shown, "artifactValue", 1, players(shown), {}, false, RESOURCE_IDS, ["major", "relic"]);
        expect(html).toContain(`${marker(shown, 0)}Red: <strong>72,000</strong> (major 66,000, relic 6,000)<br>`);
    });

    it("break the count down the same way, leaving out classes the player has none of", () => {
        const shown = shownWith(DEFAULT_ARTIFACT_CLASSES);
        const html = tooltipHtml(shown, "artifactCount", 1, players(shown), {}, false, RESOURCE_IDS, DEFAULT_ARTIFACT_CLASSES);
        expect(html).toContain(`Red: <strong>17</strong> (treasure 1, minor 3, major 12, relic 1)<br>`);
        expect(html).not.toContain("scrolls");
        expect(html).not.toContain("combination");
    });

    it("show the total alone for a player with none", () => {
        const shown = shownWith(DEFAULT_ARTIFACT_CLASSES);
        const html = tooltipHtml(shown, "artifactValue", 0, players(shown), {}, false, RESOURCE_IDS, DEFAULT_ARTIFACT_CLASSES);
        expect(html).toContain(`${marker(shown, 0)}Red: <strong>0</strong><br>`);
    });

    it("follow the ticked classes in the chart settings", () => {
        const shown = shownWith(["relic"]);
        const option = statChartOption(shown, "artifactValue", { ...detail, artifactClasses: ["relic"] });
        const html = (option.tooltip.formatter as (p: { dataIndex: number }[]) => string)([{ dataIndex: 1 }]);
        expect(html).toContain(`Red: <strong>6,000</strong> (relic 6,000)<br>`);
    });

    it("show the best artifact's picture and name, as Best creature does", () => {
        const shown = shownWith(DEFAULT_ARTIFACT_CLASSES);
        const html = tooltipHtml(shown, "bestArtifact", 1, players(shown), {}, false, RESOURCE_IDS, DEFAULT_ARTIFACT_CLASSES);
        const img = `<img class="tooltip-icon" src="assets/artifacts/CapeOfVelocity.gif" alt="" width="32" height="32">`;
        expect(html).toContain(`Red:</span><span>${img}</span><span><strong>Cape of Velocity</strong> <span class="tooltip-small">10,000</span></span>`);
        expect(html).toContain("tooltip-pictures");
    });

    it("give shares in the stacked view with only Combination ticked, and — for a player out", () => {
        // Blue out of the game on day 2: 0 that day and empty after, as for every statistic.
        const out = {
            ...full,
            players: full.players.map((p) =>
                p.id === "blue"
                    ? {
                          ...p,
                          values: Object.fromEntries(
                              Object.entries(p.values).map(([id, row]) => [id, [row[0] ?? null, 0, null, null]]),
                          ),
                      }
                    : p,
            ),
        };
        const shown = withArtifactCharts(out, ["combination"]);
        const stacked = series(statChartOption(shown, "artifactValue", { ...share, artifactClasses: ["combination"] })).filter(
            (s) => s.id !== undefined,
        );
        for (const s of stacked) {
            expect(s.data.every((v) => v === null || Number.isFinite(v)), s.id).toBe(true);
        }
        // Day 3: shares of the players with combination artifacts add up to 100%.
        const day3 = stacked.map((s) => s.data[2] ?? 0);
        expect(day3.reduce((a, b) => a + b, 0)).toBeCloseTo(100, 9);
        const html = tooltipHtml(shown, "artifactValue", 2, shown.players.slice(0, 2), {}, true, RESOURCE_IDS, ["combination"]);
        expect(html).toContain(`${marker(shown, 1)}Blue: <strong>—</strong>`);
        expect(html).toMatch(/Red: <strong>\d+\.\d%<\/strong> \([\d,]+; combination [\d,]+\)<br>/);
        // Day 1: no one has any, so there is nothing to divide.
        const first = tooltipHtml(shown, "artifactValue", 0, shown.players.slice(0, 2), {}, true, RESOURCE_IDS, ["combination"]);
        expect(first).toContain(`Red: <strong>—</strong> (0)<br>`);
        expect(first).not.toContain("NaN");
    });
});
