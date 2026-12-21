// Charts saved as PNG images: one at a time, or all of them in a ZIP file.
//
// Each image is drawn from scratch at a fixed size with the chart's title, so it looks the same
// whatever the size of the window.

import { statChartOption, type ChartSettings } from "./chart";
import { ARMY_COMPOSITION_ID } from "./composition";
import { echarts } from "./echarts";
import type { ChartType } from "./options";
import { DEFAULT_ARTIFACT_CLASSES, artifactsTitle, isArtifactChart, type ArtifactClass } from "./artifacts";
import { RESOURCE_IDS, RESOURCES_STAT_ID, resourcesTitle, type ResourceId } from "./resources";
import { zipStore } from "./zip";
import type { Dataset, StatInfo } from "./wasm/pkg/h3wasm";

export const EXPORT_WIDTH = 1600;
export const EXPORT_HEIGHT = 900;
/** Pixels per chart pixel, so the image stays sharp on high-resolution screens and in print. */
export const EXPORT_PIXEL_RATIO = 2;

/** Text without control characters, which some maps put in their names. */
export function printable(text: string): string {
    return text.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
}

/** A file name from any text: no characters that file systems reject, never empty. */
export function fileName(text: string, extension: string): string {
    const base = printable(text)
        .replace(/[\\/:*?"<>|]+/g, "_")
        .replace(/^[.\s]+|[.\s]+$/g, "")
        .slice(0, 120);
    return `${base || "chart"}.${extension}`;
}

/** The image's name: the map and the statistic, such as "My map - Gold.png". */
export function chartFileName(dataset: Dataset, stat: StatInfo): string {
    return fileName(`${printable(dataset.map.name)} - ${stat.name}`, "png");
}

/**
 * The title above a chart in its image. The Resources chart names the resources it adds up, and
 * the artifact charts the classes.
 */
export function chartTitleText(
    stat: StatInfo,
    chartType: ChartType,
    resources: readonly ResourceId[],
    artifactClasses: readonly ArtifactClass[] = DEFAULT_ARTIFACT_CLASSES,
): string {
    let name = stat.name;
    if (stat.id === RESOURCES_STAT_ID) {
        name = resourcesTitle(resources);
    } else if (isArtifactChart(stat.id)) {
        name = artifactsTitle(stat, artifactClasses);
    }
    return chartType === "share" ? `${name}, share of the total` : name;
}

/**
 * The image's title: the statistic's name, and under it the map name, then the chart's
 * description if it has one. Games remembered before descriptions have no `description` field.
 */
export function chartTitle(
    dataset: Dataset,
    stat: StatInfo,
    chartType: ChartType,
    resources: readonly ResourceId[] = RESOURCE_IDS,
    artifactClasses: readonly ArtifactClass[] = DEFAULT_ARTIFACT_CLASSES,
): { text: string; subtext: string } {
    const text = chartTitleText(stat, chartType, resources, artifactClasses);
    const map = printable(dataset.map.name);
    return { text, subtext: stat.description ? `${map}\n${stat.description}` : map };
}

/**
 * The charts to save with "all charts": every one, but Resources only when a resource is ticked,
 * the artifact charts only when a class is, and not Army composition, which is no chart.
 */
export function exportedStats(
    dataset: Dataset,
    resources: readonly ResourceId[],
    artifactClasses: readonly ArtifactClass[] = DEFAULT_ARTIFACT_CLASSES,
): StatInfo[] {
    return dataset.playerStats.filter(
        (s) =>
            (s.id !== RESOURCES_STAT_ID || resources.length > 0) &&
            (!isArtifactChart(s.id) || artifactClasses.length > 0) &&
            s.id !== ARMY_COMPOSITION_ID,
    );
}

/** Draw one chart off screen and return it as a PNG image. */
export async function chartPng(dataset: Dataset, stat: StatInfo, settings: Omit<ChartSettings, "compact" | "title">): Promise<Blob> {
    const element = document.createElement("div");
    const chart = echarts.init(element, null, { renderer: "canvas", width: EXPORT_WIDTH, height: EXPORT_HEIGHT });
    try {
        const title = chartTitle(
            dataset,
            stat,
            settings.chartType,
            settings.resources ?? RESOURCE_IDS,
            settings.artifactClasses ?? DEFAULT_ARTIFACT_CLASSES,
        );
        chart.setOption(statChartOption(dataset, stat.id, { ...settings, compact: false, title }));
        const url = chart.getDataURL({
            type: "png",
            pixelRatio: EXPORT_PIXEL_RATIO,
            backgroundColor: settings.theme.tooltipBackground,
        });
        return await (await fetch(url)).blob();
    } finally {
        chart.dispose();
    }
}

/** Every chart as a PNG image in one ZIP file, from the data set the page shows. */
export async function chartsZip(dataset: Dataset, settings: Omit<ChartSettings, "compact" | "title">): Promise<Blob> {
    const entries = [];
    for (const stat of exportedStats(dataset, settings.resources ?? RESOURCE_IDS, settings.artifactClasses ?? DEFAULT_ARTIFACT_CLASSES)) {
        const png = await chartPng(dataset, stat, settings);
        entries.push({ name: chartFileName(dataset, stat), data: new Uint8Array(await png.arrayBuffer()) });
    }
    return new Blob([zipStore(entries)], { type: "application/zip" });
}

/** Have the browser save the file. */
export function download(blob: Blob, name: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    // Some browsers read the file after the click returns.
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
