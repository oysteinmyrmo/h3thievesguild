import { describe, expect, it } from "vitest";
import {
    COLOURS,
    DEFAULT_HANDICAP_INPUTS,
    DIFFICULTIES,
    IN_GAME_HANDICAPS,
    calculateHandicap,
    cleanHandicapInputs,
    playerHeading,
    randomiseTurnOrder,
    transferText,
    type HandicapInputs,
} from "../../src/lib/handicap";
import { initWasm } from "./saves";

/** The defaults with some players changed. */
function inputs(changes: Partial<HandicapInputs> = {}): HandicapInputs {
    return { ...structuredClone(DEFAULT_HANDICAP_INPUTS), ...changes };
}

describe("the handicap inputs", () => {
    it("default to Expert and three players with no handicap", () => {
        expect(DEFAULT_HANDICAP_INPUTS.difficulty).toBe("expert");
        expect(DEFAULT_HANDICAP_INPUTS.count).toBe(3);
        expect(DEFAULT_HANDICAP_INPUTS.players).toHaveLength(8);
        expect(DEFAULT_HANDICAP_INPUTS.players.map((p) => p.name)).toEqual([
            "Player 1",
            "Player 2",
            "Player 3",
            "Player 4",
            "Player 5",
            "Player 6",
            "Player 7",
            "Player 8",
        ]);
        expect(DEFAULT_HANDICAP_INPUTS.players.every((p) => p.handicap === 0)).toBe(true);
        expect(DEFAULT_HANDICAP_INPUTS.players.every((p) => p.inGameHandicap === "none")).toBe(true);
        expect(COLOURS).toEqual(["Red", "Blue", "Tan", "Green", "Orange", "Purple", "Teal", "Pink"]);
        expect(DIFFICULTIES.map((d) => d.label)).toEqual(["Easy", "Normal", "Hard", "Expert", "Impossible"]);
        expect(IN_GAME_HANDICAPS).toEqual([
            { value: "none", label: "No handicap" },
            { value: "mild", label: "Mild handicap" },
            { value: "severe", label: "Severe handicap" },
        ]);
    });

    it("are the defaults when nothing is stored", () => {
        for (const value of [undefined, null, 7, "x", []]) {
            expect(cleanHandicapInputs(value)).toEqual(DEFAULT_HANDICAP_INPUTS);
        }
    });

    it("keep what is valid", () => {
        const valid = inputs({ difficulty: "impossible", count: 8 });
        valid.players[7] = { name: "Ålesund {a} <b>&\"'", handicap: 10, inGameHandicap: "severe" };
        valid.players[0] = { name: "", handicap: 4, inGameHandicap: "mild" };
        expect(cleanHandicapInputs(structuredClone(valid))).toEqual(valid);
    });

    it("fall back to the default for each value that is not valid", () => {
        expect(cleanHandicapInputs({ difficulty: "hardest" }).difficulty).toBe("expert");
        for (const count of [1, 9, 2.5, "3", null]) {
            expect(cleanHandicapInputs({ count }).count).toBe(3);
        }
        const players = [
            { name: "Alice", handicap: 0.35, inGameHandicap: "hard" },
            { name: "Bob", handicap: "x", inGameHandicap: 2 },
            { name: 7, handicap: 3, inGameHandicap: "mild" },
            { name: null, handicap: 11, inGameHandicap: null },
            { handicap: -1 },
            "not a player",
        ];
        expect(cleanHandicapInputs({ players }).players.slice(0, 6)).toEqual([
            { name: "Alice", handicap: 0, inGameHandicap: "none" },
            { name: "Bob", handicap: 0, inGameHandicap: "none" },
            { name: "Player 3", handicap: 3, inGameHandicap: "mild" },
            { name: "Player 4", handicap: 0, inGameHandicap: "none" },
            { name: "Player 5", handicap: 0, inGameHandicap: "none" },
            { name: "Player 6", handicap: 0, inGameHandicap: "none" },
        ]);
        // Missing players get their defaults, so there are always eight.
        expect(cleanHandicapInputs({ players: [] }).players).toEqual(DEFAULT_HANDICAP_INPUTS.players);
    });

    it("cut a name to 127 characters, as the C++ text field does", () => {
        const name = "x".repeat(200);
        const cleaned = cleanHandicapInputs({ players: [{ name, handicap: 0 }] });
        expect(cleaned.players[0]!.name).toBe("x".repeat(127));
    });

    it("keep the players beyond the number playing", () => {
        const stored = inputs({ count: 2 });
        stored.players[2] = { name: "Carol", handicap: 5, inGameHandicap: "mild" };
        stored.players[7] = { name: "Hank", handicap: 1, inGameHandicap: "severe" };
        const cleaned = cleanHandicapInputs(structuredClone(stored));
        expect(cleaned.count).toBe(2);
        expect(cleaned.players[2]).toEqual({ name: "Carol", handicap: 5, inGameHandicap: "mild" });
        expect(cleaned.players[7]).toEqual({ name: "Hank", handicap: 1, inGameHandicap: "severe" });
    });
});

describe("randomising the turn order", () => {
    const before = inputs({ count: 4 });
    before.players = before.players.map((p, i) => ({
        name: `P${i}`,
        handicap: i,
        inGameHandicap: IN_GAME_HANDICAPS[i % 3]!.value,
    }));

    it("keeps each name with its handicap and in-game handicap, and leaves the others alone", () => {
        let call = 0;
        const values = [0.1, 0.7, 0.3];
        const after = randomiseTurnOrder(before, () => values[call++ % values.length]!);
        const playing = after.players.slice(0, 4);
        expect(playing.map((p) => p.name)).not.toEqual(["P0", "P1", "P2", "P3"]);
        expect([...playing].sort((a, b) => a.handicap - b.handicap)).toEqual(before.players.slice(0, 4));
        for (const player of playing) {
            expect(player.name).toBe(`P${player.handicap}`);
            expect(player.inGameHandicap).toBe(IN_GAME_HANDICAPS[player.handicap % 3]!.value);
        }
        expect(after.players.slice(4)).toEqual(before.players.slice(4));
        expect(after.difficulty).toBe(before.difficulty);
        expect(after.count).toBe(4);
        // The inputs given are not changed.
        expect(before.players[0]).toEqual({ name: "P0", handicap: 0, inGameHandicap: "none" });
    });

    it("copes with a random source that returns 1", () => {
        const after = randomiseTurnOrder(before, () => 1);
        expect([...after.players.slice(0, 4)].sort((a, b) => a.handicap - b.handicap)).toEqual(
            before.players.slice(0, 4),
        );
    });
});

describe("transfer lines", () => {
    it("name the receiver by colour and name, with each amount", () => {
        const transfer = { from: 0, to: 1, amounts: { gold: 5320, normal: 11, magic: 12 } };
        expect(transferText(transfer, inputs())).toBe(
            "Transfer to Blue (Player 2): 5320 gold, 11 normal resource, 12 magic resource",
        );
    });

    it("leave out the amounts that are 0", () => {
        expect(transferText({ from: 0, to: 1, amounts: { gold: 0, normal: 11, magic: 12 } }, inputs())).toBe(
            "Transfer to Blue (Player 2): 11 normal resource, 12 magic resource",
        );
        expect(transferText({ from: 1, to: 2, amounts: { gold: 15000, normal: 0, magic: 0 } }, inputs())).toBe(
            "Transfer to Tan (Player 3): 15000 gold",
        );
    });
});

describe("player names in the results", () => {
    it("are the name and the colour", () => {
        const given = inputs();
        given.players[1]!.name = "<b>{x}</b>";
        expect(playerHeading(0, given)).toBe("Player 1 (Red)");
        expect(playerHeading(1, given)).toBe("<b>{x}</b> (Blue)");
    });

    it("are the slot's default name when the name is empty or only spaces", () => {
        const given = inputs();
        given.players[1]!.name = "";
        given.players[2]!.name = "   ";
        expect(playerHeading(1, given)).toBe("Player 2 (Blue)");
        expect(playerHeading(2, given)).toBe("Player 3 (Tan)");
        expect(transferText({ from: 0, to: 1, amounts: { gold: 5, normal: 0, magic: 0 } }, given)).toBe(
            "Transfer to Blue (Player 2): 5 gold",
        );
        expect(transferText({ from: 0, to: 2, amounts: { gold: 5, normal: 0, magic: 0 } }, given)).toBe(
            "Transfer to Tan (Player 3): 5 gold",
        );
        // The inputs keep the name as typed.
        expect(given.players[1]!.name).toBe("");
    });
});

describe("calculating", () => {
    it("gives exact shares, with only Tan's transfer", () => {
        initWasm();
        const given = inputs();
        given.players[0]!.handicap = 6;
        given.players[1]!.handicap = 2;
        given.players[2]!.handicap = 10;
        given.players[3]!.handicap = 7; // Not playing, so not counted.
        const result = calculateHandicap(given);
        expect(result.players).toHaveLength(3);
        expect(result.players.map((p) => p.resources)).toEqual([
            { gold: 7000, normal: 15, magic: 16 },
            { gold: 12320, normal: 26, magic: 28 },
            { gold: 1680, normal: 4, magic: 4 },
        ]);
        // The C++ tool also has Red send Blue 1 of each, from float error.
        expect(result.transfers).toEqual([{ from: 2, to: 1, amounts: { gold: 5320, normal: 11, magic: 12 } }]);
    });

    it("cuts a player's start by their in-game handicap", () => {
        initWasm();
        const given = inputs();
        given.players[0]!.inGameHandicap = "severe";
        given.players[3]!.inGameHandicap = "mild"; // Not playing, so not counted.
        const result = calculateHandicap(given);
        expect(result.players.map((p) => p.resources)).toEqual([
            { gold: 4000, normal: 9, magic: 8 },
            { gold: 7000, normal: 15, magic: 16 },
            { gold: 7000, normal: 15, magic: 16 },
        ]);
        expect(result.transfers).toEqual([]);
        // The in-game handicap does not build a marketplace.
        expect(result.players[0]!.marketplace).toBe(false);
    });

    it("gives no transfers and no marketplace without handicaps", () => {
        initWasm();
        const result = calculateHandicap(inputs());
        expect(result.transfers).toEqual([]);
        expect(result.players.every((p) => !p.marketplace)).toBe(true);
    });
});
