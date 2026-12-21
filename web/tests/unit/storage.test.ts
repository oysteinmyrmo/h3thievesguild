// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_HANDICAP_INPUTS } from "../../src/lib/handicap";
import { COMPOSITION_ORDERS, COMPOSITION_TOPS, DEFAULT_OPTIONS, cleanOptions } from "../../src/lib/options";
import { RESOURCE_IDS } from "../../src/lib/resources";
import { DEFAULT_ARTIFACT_CLASSES } from "../../src/lib/artifacts";
import {
    HANDICAP_KEY,
    OPTIONS_KEY,
    STORAGE_KEY,
    THEME_KEY,
    forgetGame,
    recallGame,
    recallHandicapInputs,
    recallOptions,
    recallThemeMode,
    rememberGame,
    rememberHandicapInputs,
    rememberOptions,
    rememberThemeMode,
} from "../../src/lib/storage";
import { RESOURCES, dataset } from "./saves";

beforeEach(() => localStorage.clear());
afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

describe("remembering the last game", () => {
    const game = dataset(RESOURCES);

    it("stores and restores the data set", () => {
        expect(rememberGame(game, {})).toBe(true);
        const restored = recallGame();
        expect(restored?.dataset).toEqual(game);
        expect(restored?.names).toEqual({});
        expect(Date.parse(restored!.savedAt)).not.toBeNaN();
    });

    it("stores the players' names with it, whatever characters they have", () => {
        const names = { red: "Ålesund {a} <b>&\"'", blue: "  spaced  ", teal: "👑 Ἀθηνᾶ" };
        rememberGame(game, names);
        expect(recallGame()?.names).toEqual(names);
    });

    it("keeps only names of players in the game, and only text", () => {
        const stored = { dataset: game, savedAt: new Date().toISOString(), names: { red: "Alice", nobody: "x", blue: 7, tan: "   " } };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
        expect(recallGame()?.names).toEqual({ red: "Alice" });
    });

    it("restores games remembered before players had names", () => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ dataset: game, savedAt: new Date().toISOString() }));
        expect(recallGame()?.names).toEqual({});
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ dataset: game, savedAt: new Date().toISOString(), names: null }));
        expect(recallGame()?.names).toEqual({});
    });

    it("forgets it", () => {
        rememberGame(game, {});
        forgetGame();
        expect(recallGame()).toBeUndefined();
    });

    it("ignores missing, damaged or foreign data", () => {
        expect(recallGame()).toBeUndefined();
        for (const text of ["not json", "null", "{}", '{"dataset":{},"savedAt":"x"}', '{"dataset":{"days":[]}}']) {
            localStorage.setItem(STORAGE_KEY, text);
            expect(recallGame()).toBeUndefined();
        }
    });

    it("copes without storage, or with storage that fails", () => {
        vi.stubGlobal("localStorage", undefined);
        expect(rememberGame(game, {})).toBe(false);
        expect(recallGame()).toBeUndefined();
        expect(() => forgetGame()).not.toThrow();
        vi.unstubAllGlobals();
        const fail = () => {
            throw new Error("quota or denied");
        };
        const spies = [
            vi.spyOn(localStorage, "getItem").mockImplementation(fail),
            vi.spyOn(localStorage, "setItem").mockImplementation(fail),
            vi.spyOn(localStorage, "removeItem").mockImplementation(fail),
        ];
        expect(rememberGame(game, {})).toBe(false);
        expect(recallGame()).toBeUndefined();
        expect(() => forgetGame()).not.toThrow();
        // Restored here: restoreAllMocks in afterEach does not undo spies on happy-dom's storage.
        spies.forEach((spy) => spy.mockRestore());
    });
});

describe("remembering the chart options", () => {
    it("numbers the days on the x-axis until told otherwise", () => {
        expect(DEFAULT_OPTIONS).toEqual({
            xAxis: "day",
            chartType: "lines",
            resources: [...RESOURCE_IDS],
            artifactClasses: DEFAULT_ARTIFACT_CLASSES,
            compositionTop: 7,
            compositionOrder: "best",
        });
        expect(recallOptions()).toEqual(DEFAULT_OPTIONS);
    });

    it("stores and restores them, apart from the game", () => {
        const options = {
            xAxis: "date",
            chartType: "share",
            resources: ["wood", "ore"],
            artifactClasses: ["relic"],
            compositionTop: "all",
            compositionOrder: "total",
        } as const;
        expect(
            rememberOptions({ ...options, resources: [...options.resources], artifactClasses: [...options.artifactClasses] }),
        ).toBe(true);
        expect(recallOptions()).toEqual(options);
        forgetGame();
        expect(recallOptions()).toEqual(options);
    });

    it("keeps options stored before there was a chart type, with lines", () => {
        localStorage.setItem(OPTIONS_KEY, '{"xAxis":"date"}');
        expect(recallOptions()).toEqual({ ...DEFAULT_OPTIONS, xAxis: "date" });
    });

    it("ticks every resource for options stored before there were resources", () => {
        localStorage.setItem(OPTIONS_KEY, '{"xAxis":"date","chartType":"share"}');
        expect(recallOptions()).toEqual({ ...DEFAULT_OPTIONS, xAxis: "date", chartType: "share", resources: [...RESOURCE_IDS] });
    });

    it("ticks the default artifact classes for options stored before there were any", () => {
        localStorage.setItem(OPTIONS_KEY, '{"xAxis":"date","chartType":"share","resources":["wood"]}');
        expect(recallOptions()).toEqual({ ...DEFAULT_OPTIONS, xAxis: "date", chartType: "share", resources: ["wood"] });
    });

    it("keeps only known artifact classes from the stored choice, in class order, and an empty choice empty", () => {
        localStorage.setItem(OPTIONS_KEY, '{"artifactClasses":["scrolls","nope","minor"]}');
        expect(recallOptions().artifactClasses).toEqual(["minor", "scrolls"]);
        localStorage.setItem(OPTIONS_KEY, '{"artifactClasses":[]}');
        expect(recallOptions().artifactClasses).toEqual([]);
        localStorage.setItem(OPTIONS_KEY, '{"artifactClasses":"relic"}');
        expect(recallOptions().artifactClasses).toEqual(DEFAULT_ARTIFACT_CLASSES);
    });

    it("keeps only known resources from the stored choice, and an empty choice empty", () => {
        localStorage.setItem(OPTIONS_KEY, '{"resources":["gems","nope"]}');
        expect(recallOptions().resources).toEqual(["gems"]);
        localStorage.setItem(OPTIONS_KEY, '{"resources":[]}');
        expect(recallOptions().resources).toEqual([]);
    });

    it("keeps a valid Army composition choice, and falls back to Top 7 and Best creature otherwise", () => {
        expect(cleanOptions({ compositionTop: 15, compositionOrder: "total" })).toEqual({
            ...DEFAULT_OPTIONS,
            compositionTop: 15,
            compositionOrder: "total",
        });
        expect(cleanOptions({ compositionTop: "all" }).compositionTop).toBe("all");
        for (const top of [5, "7", 0, null, "everything"]) {
            expect(cleanOptions({ compositionTop: top }).compositionTop).toBe(7);
        }
        for (const order of ["worst", 1, null]) {
            expect(cleanOptions({ compositionOrder: order }).compositionOrder).toBe("best");
        }
        localStorage.setItem(OPTIONS_KEY, '{"compositionTop":5,"compositionOrder":"worst"}');
        expect(recallOptions()).toEqual(DEFAULT_OPTIONS);
    });

    it("labels the Army composition choices as the game would", () => {
        expect(COMPOSITION_TOPS.map((t) => t.label)).toEqual(["Top 3", "Top 7", "Top 10", "Top 15", "Top 20", "All"]);
        expect(COMPOSITION_ORDERS.map((o) => o.label)).toEqual(["Best creature", "Highest value"]);
    });

    it("falls back to the default for anything not valid", () => {
        for (const text of ["not json", "null", "7", "{}", '{"xAxis":"weeks"}', '{"xAxis":1}', '{"chartType":"pie"}']) {
            localStorage.setItem(OPTIONS_KEY, text);
            expect(recallOptions()).toEqual(DEFAULT_OPTIONS);
        }
        expect(cleanOptions({ xAxis: "date", other: 1 })).toEqual({ ...DEFAULT_OPTIONS, xAxis: "date" });
        expect(cleanOptions({ xAxis: "nope", chartType: "share" })).toEqual({ ...DEFAULT_OPTIONS, chartType: "share" });
    });

    it("copes without storage, or with storage that fails", () => {
        vi.stubGlobal("localStorage", undefined);
        expect(rememberOptions({ ...DEFAULT_OPTIONS, xAxis: "date" })).toBe(false);
        expect(recallOptions()).toEqual(DEFAULT_OPTIONS);
        vi.unstubAllGlobals();
        const spy = vi.spyOn(localStorage, "getItem").mockImplementation(() => {
            throw new Error("denied");
        });
        expect(recallOptions()).toEqual(DEFAULT_OPTIONS);
        spy.mockRestore();
    });
});

describe("remembering the theme", () => {
    it("follows the system until told otherwise", () => {
        expect(recallThemeMode()).toBe("system");
    });

    it("stores and restores light or dark, apart from the game", () => {
        for (const mode of ["dark", "light", "system"] as const) {
            expect(rememberThemeMode(mode)).toBe(true);
            expect(recallThemeMode()).toBe(mode);
        }
        rememberThemeMode("dark");
        forgetGame();
        expect(recallThemeMode()).toBe("dark");
    });

    it("falls back to the system for anything not valid", () => {
        for (const text of ["", "Dark", "blue", '"dark"', "null"]) {
            localStorage.setItem(THEME_KEY, text);
            expect(recallThemeMode()).toBe("system");
        }
    });

    it("copes without storage", () => {
        vi.stubGlobal("localStorage", undefined);
        expect(rememberThemeMode("dark")).toBe(false);
        expect(recallThemeMode()).toBe("system");
    });
});

describe("remembering the handicap inputs", () => {
    it("start with the defaults", () => {
        expect(recallHandicapInputs()).toEqual(DEFAULT_HANDICAP_INPUTS);
    });

    it("stores and restores them, apart from the game", () => {
        const inputs = structuredClone(DEFAULT_HANDICAP_INPUTS);
        inputs.difficulty = "hard";
        inputs.count = 2;
        inputs.players[0] = { name: "Ålesund {a} <b>", handicap: 6, inGameHandicap: "severe" };
        inputs.players[5] = { name: "Frank", handicap: 3, inGameHandicap: "mild" };
        expect(rememberHandicapInputs(inputs)).toBe(true);
        expect(recallHandicapInputs()).toEqual(inputs);
        forgetGame();
        expect(recallHandicapInputs()).toEqual(inputs);
    });

    it("gives everyone no in-game handicap when stored before there was one", () => {
        const players = DEFAULT_HANDICAP_INPUTS.players.map((p, i) => ({ name: `Old ${i}`, handicap: i }));
        localStorage.setItem(HANDICAP_KEY, JSON.stringify({ difficulty: "hard", count: 4, players }));
        const recalled = recallHandicapInputs();
        expect(recalled.difficulty).toBe("hard");
        expect(recalled.count).toBe(4);
        expect(recalled.players).toEqual(players.map((p) => ({ ...p, inGameHandicap: "none" })));
    });

    it("falls back to the defaults for damaged data", () => {
        for (const text of ["not json", "null", "7", "{}"]) {
            localStorage.setItem(HANDICAP_KEY, text);
            expect(recallHandicapInputs()).toEqual(DEFAULT_HANDICAP_INPUTS);
        }
    });

    it("copes without storage, or with storage that fails", () => {
        vi.stubGlobal("localStorage", undefined);
        expect(rememberHandicapInputs(DEFAULT_HANDICAP_INPUTS)).toBe(false);
        expect(recallHandicapInputs()).toEqual(DEFAULT_HANDICAP_INPUTS);
        vi.unstubAllGlobals();
        const fail = () => {
            throw new Error("denied");
        };
        const spies = [
            vi.spyOn(localStorage, "getItem").mockImplementation(fail),
            vi.spyOn(localStorage, "setItem").mockImplementation(fail),
        ];
        expect(rememberHandicapInputs(DEFAULT_HANDICAP_INPUTS)).toBe(false);
        expect(recallHandicapInputs()).toEqual(DEFAULT_HANDICAP_INPUTS);
        spies.forEach((spy) => spy.mockRestore());
    });
});
