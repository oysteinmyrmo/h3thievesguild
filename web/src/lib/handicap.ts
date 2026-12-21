// The Handicap calculator's inputs, and how they reach the rules in Rust. The rules themselves
// (`handicap` in the WebAssembly module) are a port of the Handicap tool in homm3webtools.

import init, {
    handicap,
    type Difficulty,
    type HandicapResult,
    type InGameHandicap,
    type Transfer,
} from "./wasm/pkg/h3wasm";

/** The slot colours, in turn order. */
export const COLOURS = ["Red", "Blue", "Tan", "Green", "Orange", "Purple", "Teal", "Pink"] as const;

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = COLOURS.length;

/** The longest name, as in the C++ tool's text field. */
export const MAX_NAME_LENGTH = 127;

export const DIFFICULTIES: readonly { value: Difficulty; label: string }[] = [
    { value: "easy", label: "Easy" },
    { value: "normal", label: "Normal" },
    { value: "hard", label: "Hard" },
    { value: "expert", label: "Expert" },
    { value: "impossible", label: "Impossible" },
];

/** Named as in the game's setup screen. */
export const IN_GAME_HANDICAPS: readonly { value: InGameHandicap; label: string }[] = [
    { value: "none", label: "No handicap" },
    { value: "mild", label: "Mild handicap" },
    { value: "severe", label: "Severe handicap" },
];

export interface HandicapPlayer {
    name: string;
    /** In tenths, 0 to 10. */
    handicap: number;
    inGameHandicap: InGameHandicap;
}

export interface HandicapInputs {
    difficulty: Difficulty;
    /** How many players play: the first `count` of `players`. */
    count: number;
    /**
     * Always eight, so lowering the number of players and raising it again keeps the names,
     * handicaps and in-game handicaps of the players in between.
     */
    players: HandicapPlayer[];
}

function defaultName(index: number): string {
    return `Player ${index + 1}`;
}

export const DEFAULT_HANDICAP_INPUTS: HandicapInputs = {
    difficulty: "expert",
    count: 3,
    players: COLOURS.map((_, i) => ({ name: defaultName(i), handicap: 0, inGameHandicap: "none" })),
};

function isWholeIn(value: unknown, min: number, max: number): value is number {
    return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;
}

function record(value: unknown): Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

/** Inputs from untrusted storage: each value that is not valid falls back to its default. */
export function cleanHandicapInputs(value: unknown): HandicapInputs {
    const stored = record(value);
    const difficulty = DIFFICULTIES.find((d) => d.value === stored.difficulty)?.value ?? DEFAULT_HANDICAP_INPUTS.difficulty;
    const count = isWholeIn(stored.count, MIN_PLAYERS, MAX_PLAYERS) ? stored.count : DEFAULT_HANDICAP_INPUTS.count;
    const players = Array.isArray(stored.players) ? (stored.players as unknown[]) : [];
    return {
        difficulty,
        count,
        players: COLOURS.map((_, i) => {
            const player = record(players[i]);
            // Cut by characters, not UTF-16 units, so no character is split in two.
            const name =
                typeof player.name === "string"
                    ? Array.from(player.name).slice(0, MAX_NAME_LENGTH).join("")
                    : defaultName(i);
            const handicap = isWholeIn(player.handicap, 0, 10) ? player.handicap : 0;
            // Inputs stored before the in-game handicap was added have none.
            const inGameHandicap = IN_GAME_HANDICAPS.find((h) => h.value === player.inGameHandicap)?.value ?? "none";
            return { name, handicap, inGameHandicap };
        }),
    };
}

/**
 * Shuffle the playing players among the slots (a Fisher–Yates shuffle). Each name stays with its
 * handicap and in-game handicap; players beyond `count` are left alone.
 */
export function randomiseTurnOrder(inputs: HandicapInputs, random: () => number = Math.random): HandicapInputs {
    const players = inputs.players.map((p) => ({ ...p }));
    for (let i = inputs.count - 1; i > 0; i--) {
        const j = Math.min(i, Math.floor(random() * (i + 1)));
        [players[i], players[j]] = [players[j]!, players[i]!];
    }
    return { ...inputs, players };
}

/** The name to show for a slot: as typed, or the slot's default when it is empty or only spaces. */
function shownName(index: number, inputs: HandicapInputs): string {
    const name = inputs.players[index]?.name ?? "";
    return name.trim() === "" ? defaultName(index) : name;
}

/** A player's heading in the results: "Player 2 (Blue)". */
export function playerHeading(index: number, inputs: HandicapInputs): string {
    return `${shownName(index, inputs)} (${COLOURS[index] ?? ""})`;
}

/** "Transfer to Blue (Player 2): 5320 gold, 11 normal resource, 12 magic resource", without parts that are 0. */
export function transferText(transfer: Transfer, inputs: HandicapInputs): string {
    const { gold, normal, magic } = transfer.amounts;
    const parts = [
        gold > 0 ? `${gold} gold` : "",
        normal > 0 ? `${normal} normal resource` : "",
        magic > 0 ? `${magic} magic resource` : "",
    ].filter(Boolean);
    const colour = COLOURS[transfer.to] ?? "";
    return `Transfer to ${colour} (${shownName(transfer.to, inputs)}): ${parts.join(", ")}`;
}

/** Each playing player's result, and the transfers. The WebAssembly module must be loaded. */
export function calculateHandicap(inputs: HandicapInputs): HandicapResult {
    const playing = inputs.players.slice(0, inputs.count);
    return handicap({
        difficulty: inputs.difficulty,
        handicaps: playing.map((p) => p.handicap),
        inGameHandicaps: playing.map((p) => p.inGameHandicap),
    });
}

let loading: Promise<unknown> | undefined;

/** Load the WebAssembly module on the main thread, once. The parser's worker has its own copy. */
export async function loadCalculators(): Promise<void> {
    loading ??= init();
    await loading;
}
