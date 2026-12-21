// The artifact charts: Artifact value, Artifact count and Best artifact over the artifact classes
// the user ticked.
//
// The data set has the value, count and best artifact of each of six classes, 18 statistics in
// all; `withArtifactCharts` swaps them for the three charts the page shows, the way
// `withResourcesChart` does for the resources.

import type { Dataset, PlayerSeries, StatInfo } from "./wasm/pkg/h3wasm";

/** The artifact classes, in the order they are listed. */
export const ARTIFACT_CLASSES = ["treasure", "minor", "major", "relic", "combination", "scrolls"] as const;

export type ArtifactClass = (typeof ARTIFACT_CLASSES)[number];

/** The checkbox labels. */
export const ARTIFACT_CLASS_NAMES: Record<ArtifactClass, string> = {
    treasure: "Treasure",
    minor: "Minor",
    major: "Major",
    relic: "Relic",
    combination: "Combination",
    scrolls: "Spell scrolls",
};

/** Ticked at first: every class but Combination, which is rare. */
export const DEFAULT_ARTIFACT_CLASSES: readonly ArtifactClass[] = ["treasure", "minor", "major", "relic", "scrolls"];

/** The three charts the page shows. */
export const ARTIFACT_CHARTS = { value: "artifactValue", count: "artifactCount", best: "bestArtifact" } as const;

type ArtifactChartKind = keyof typeof ARTIFACT_CHARTS;

const KINDS: readonly ArtifactChartKind[] = ["value", "count", "best"];

/** The suffix of each class in the data set's statistic IDs, such as "artifactValueTreasure". */
const CLASS_SUFFIX: Record<ArtifactClass, string> = {
    treasure: "Treasure",
    minor: "Minor",
    major: "Major",
    relic: "Relic",
    combination: "Combination",
    scrolls: "Scrolls",
};

/** The data set's statistic for one kind of chart and one class. */
function classStatId(kind: ArtifactChartKind, artifactClass: ArtifactClass): string {
    return `${ARTIFACT_CHARTS[kind]}${CLASS_SUFFIX[artifactClass]}`;
}

const CLASS_STAT_IDS: ReadonlySet<string> = new Set(
    KINDS.flatMap((kind) => ARTIFACT_CLASSES.map((c) => classStatId(kind, c))),
);

/** Whether a chart is one of the three artifact charts. */
export function isArtifactChart(id: string | undefined): boolean {
    return id === ARTIFACT_CHARTS.value || id === ARTIFACT_CHARTS.count || id === ARTIFACT_CHARTS.best;
}

/** The ticked classes from untrusted storage, in class order. Anything but a list ticks the default. */
export function cleanArtifactClasses(value: unknown): ArtifactClass[] {
    if (!Array.isArray(value)) {
        return [...DEFAULT_ARTIFACT_CLASSES];
    }
    return ARTIFACT_CLASSES.filter((id) => value.includes(id));
}

/** A player's row of a statistic on a day, `null` when there is none. */
function at(player: PlayerSeries, id: string, day: number): number | null {
    return player.values[id]?.[day] ?? null;
}

/** The three rows of one player: sums of the ticked classes, and the best of them with its label. */
function playerCharts(player: PlayerSeries, days: number, ticked: readonly ArtifactClass[]): PlayerSeries {
    const value: (number | null)[] = [];
    const count: (number | null)[] = [];
    const best: (number | null)[] = [];
    const bestLabel: (string | null)[] = [];
    const bestIcon: (string | null)[] = [];
    for (let day = 0; day < days; day++) {
        // A day is empty when every class is: no save, or the player out of the game.
        const empty = (kind: ArtifactChartKind) =>
            ticked.length === 0 || ARTIFACT_CLASSES.every((c) => at(player, classStatId(kind, c), day) === null);
        const sum = (kind: ArtifactChartKind) =>
            empty(kind) ? null : ticked.reduce((total, c) => total + (at(player, classStatId(kind, c), day) ?? 0), 0);
        value.push(sum("value"));
        count.push(sum("count"));
        let top: number | null = null;
        let winner: ArtifactClass | null = null;
        if (!empty("best")) {
            for (const c of ticked) {
                const v = at(player, classStatId("best", c), day) ?? 0;
                // Strictly greater, so the first class keeps a tie.
                if (top === null || v > top) {
                    top = v;
                    winner = c;
                }
            }
        }
        const id = winner === null ? null : classStatId("best", winner);
        const named = id !== null && top !== null && top > 0;
        best.push(top);
        bestLabel.push(named ? (player.labels?.[id]?.[day] ?? null) : null);
        bestIcon.push(named ? (player.icons?.[id]?.[day] ?? null) : null);
    }
    return {
        ...player,
        values: {
            ...player.values,
            [ARTIFACT_CHARTS.value]: value,
            [ARTIFACT_CHARTS.count]: count,
            [ARTIFACT_CHARTS.best]: best,
        },
        labels: { ...player.labels, [ARTIFACT_CHARTS.best]: bestLabel },
        icons: { ...player.icons, [ARTIFACT_CHARTS.best]: bestIcon },
    };
}

const CHART_NAMES: Record<ArtifactChartKind, string> = {
    value: "Artifact value",
    count: "Artifact count",
    best: "Best artifact",
};

/**
 * The data set the page shows: the 18 artifact statistics replaced by three, where the first of
 * them was. Value and count are the sums of the ticked classes; best is the highest of the
 * ticked classes, named after the winning class's artifact (the first class on a tie, no name
 * when it is 0).
 *
 * A day stays empty when all six classes are empty there (no save, or the player out of the
 * game), and every day is empty when nothing is ticked. Players keep their 18 rows, which the
 * tooltip reads. A data set without the 18, such as a game remembered from before them, comes
 * back as it is. The data set given is not changed.
 */
export function withArtifactCharts(dataset: Dataset, ticked: readonly ArtifactClass[]): Dataset {
    const first = dataset.playerStats.findIndex((s) => CLASS_STAT_IDS.has(s.id));
    if (first < 0) {
        return dataset;
    }
    const charts: StatInfo[] = [];
    for (const kind of KINDS) {
        const base = dataset.playerStats.find((s) => s.id === classStatId(kind, ARTIFACT_CLASSES[0]));
        if (base) {
            // Spread, so any field a statistic has, now or later, carries over.
            charts.push({ ...base, id: ARTIFACT_CHARTS[kind], name: CHART_NAMES[kind] });
        }
    }
    const others = dataset.playerStats.filter((s) => !CLASS_STAT_IDS.has(s.id));
    const playerStats = [...others.slice(0, first), ...charts, ...others.slice(first)];
    // Each class once, whatever the caller passed.
    const summed = ARTIFACT_CLASSES.filter((c) => ticked.includes(c));
    const players = dataset.players.map((player) => playerCharts(player, dataset.days.length, summed));
    return { ...dataset, playerStats, players };
}

/**
 * What a player's Artifact value or Artifact count is made of on a day: each ticked class the
 * player has any of, in class order, lower case, such as `[["major", 12000], ["relic", 20000]]`.
 * Empty for any other chart.
 */
export function artifactBreakdown(
    player: PlayerSeries,
    chartId: string,
    day: number,
    ticked: readonly ArtifactClass[],
): [string, number][] {
    const kind = chartId === ARTIFACT_CHARTS.value ? "value" : chartId === ARTIFACT_CHARTS.count ? "count" : null;
    if (kind === null) {
        return [];
    }
    return ARTIFACT_CLASSES.filter((c) => ticked.includes(c))
        .map((c): [string, number] => [ARTIFACT_CLASS_NAMES[c].toLowerCase(), at(player, classStatId(kind, c), day) ?? 0])
        .filter(([, v]) => v > 0);
}

/** The ticked classes in class order, lower case: "major, relic". */
export function artifactClassNames(ticked: readonly ArtifactClass[]): string[] {
    return ARTIFACT_CLASSES.filter((c) => ticked.includes(c)).map((c) => ARTIFACT_CLASS_NAMES[c].toLowerCase());
}

/** The title of an artifact chart as an image, such as "Artifact value: major, relic". */
export function artifactsTitle(stat: StatInfo, ticked: readonly ArtifactClass[]): string {
    return `${stat.name}: ${artifactClassNames(ticked).join(", ")}`;
}
