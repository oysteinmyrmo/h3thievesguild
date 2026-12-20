// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { parseRoute, routeHash } from "../../src/lib/router.svelte";

describe("routes", () => {
    it.each([
        ["", { page: "saves" }],
        ["#", { page: "saves" }],
        ["#/saves", { page: "saves" }],
        ["#/saves/", { page: "saves" }],
        ["#/saves/gold", { page: "saves", stat: "gold" }],
        ["#/calculators", { page: "calculators" }],
        ["#/calculators/", { page: "calculators" }],
        ["#/calculators/handicap", { page: "calculators", calculator: "handicap" }],
        ["#/nowhere", { page: "saves" }],
    ])("parses %j", (hash, route) => {
        expect(parseRoute(hash)).toEqual(route);
    });

    it("round-trips every route", () => {
        const routes = [
            { page: "saves" },
            { page: "saves", stat: "armyStrength" },
            { page: "calculators" },
            { page: "calculators", calculator: "handicap" },
        ] as const;
        for (const route of routes) {
            expect(parseRoute(routeHash(route))).toEqual(route);
        }
    });

    it("encodes statistic IDs", () => {
        expect(routeHash({ page: "saves", stat: "a b" })).toBe("#/saves/a%20b");
        expect(parseRoute("#/saves/a%20b")).toEqual({ page: "saves", stat: "a b" });
    });

    it("gives each calculator an address", () => {
        expect(routeHash({ page: "calculators", calculator: "handicap" })).toBe("#/calculators/handicap");
        expect(routeHash({ page: "calculators" })).toBe("#/calculators");
    });
});
