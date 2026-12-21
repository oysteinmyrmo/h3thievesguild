// How the charts are drawn. The same for every game, and remembered between visits.

import { DEFAULT_ARTIFACT_CLASSES, cleanArtifactClasses, type ArtifactClass } from "./artifacts";
import { RESOURCE_IDS, cleanResources, type ResourceId } from "./resources";

/** What the x-axis shows for each day: the day number, or the month-week-day date. */
export type XAxisMode = "day" | "date";

export const X_AXIS_MODES: readonly { value: XAxisMode; label: string }[] = [
    { value: "day", label: "Day number (1, 2, 3…)" },
    { value: "date", label: "Month-week-day (1-1-1…)" },
];

/** How the players' values are drawn: a line each, or stacked areas of their share of the total. */
export type ChartType = "lines" | "share";

export const CHART_TYPES: readonly { value: ChartType; label: string }[] = [
    { value: "lines", label: "Lines (values)" },
    { value: "share", label: "Stacked area (% of total)" },
];

/** How many creature types Army composition shows per player. */
export type CompositionTop = 3 | 7 | 10 | 15 | 20 | "all";

export const COMPOSITION_TOPS: readonly { value: CompositionTop; label: string }[] = [
    { value: 3, label: "Top 3" },
    { value: 7, label: "Top 7" },
    { value: 10, label: "Top 10" },
    { value: 15, label: "Top 15" },
    { value: 20, label: "Top 20" },
    { value: "all", label: "All" },
];

/** How Army composition orders each player's creatures: by value per creature, or by count × value. */
export type CompositionOrder = "best" | "total";

export const COMPOSITION_ORDERS: readonly { value: CompositionOrder; label: string }[] = [
    { value: "best", label: "Best creature" },
    { value: "total", label: "Highest value" },
];

export interface ChartOptions {
    xAxis: XAxisMode;
    chartType: ChartType;
    /** The resources the Resources chart adds up, in game order. */
    resources: ResourceId[];
    /** The artifact classes the artifact charts show, in class order. */
    artifactClasses: ArtifactClass[];
    compositionTop: CompositionTop;
    compositionOrder: CompositionOrder;
}

export const DEFAULT_OPTIONS: ChartOptions = {
    xAxis: "day",
    chartType: "lines",
    resources: [...RESOURCE_IDS],
    artifactClasses: [...DEFAULT_ARTIFACT_CLASSES],
    compositionTop: 7,
    compositionOrder: "best",
};

/** Options from untrusted storage: each one that is not valid falls back to its default. */
export function cleanOptions(value: unknown): ChartOptions {
    const options = typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
    const xAxis = X_AXIS_MODES.find((m) => m.value === options.xAxis)?.value ?? DEFAULT_OPTIONS.xAxis;
    const chartType = CHART_TYPES.find((t) => t.value === options.chartType)?.value ?? DEFAULT_OPTIONS.chartType;
    const compositionTop = COMPOSITION_TOPS.find((t) => t.value === options.compositionTop)?.value ?? DEFAULT_OPTIONS.compositionTop;
    const compositionOrder =
        COMPOSITION_ORDERS.find((o) => o.value === options.compositionOrder)?.value ?? DEFAULT_OPTIONS.compositionOrder;
    return {
        xAxis,
        chartType,
        resources: cleanResources(options.resources),
        artifactClasses: cleanArtifactClasses(options.artifactClasses),
        compositionTop,
        compositionOrder,
    };
}

/** Light or dark pages: as the system is set, or always one of them. */
export type ThemeMode = "system" | "light" | "dark";

export const THEME_MODES: readonly { value: ThemeMode; label: string }[] = [
    { value: "system", label: "System" },
    { value: "light", label: "Light" },
    { value: "dark", label: "Dark" },
];

/** A theme from untrusted storage, or the system's if it is not valid. */
export function cleanThemeMode(value: unknown): ThemeMode {
    return THEME_MODES.find((m) => m.value === value)?.value ?? "system";
}
