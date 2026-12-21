<script lang="ts">
    // The Handicap calculator: each player's starting resources from their handicap and in-game
    // handicap. The rules run in Rust; this page takes the inputs, remembers them, and shows the
    // results.
    import { onMount } from "svelte";
    import {
        COLOURS,
        DEFAULT_HANDICAP_INPUTS,
        DIFFICULTIES,
        IN_GAME_HANDICAPS,
        MAX_NAME_LENGTH,
        MAX_PLAYERS,
        MIN_PLAYERS,
        calculateHandicap,
        loadCalculators,
        playerHeading,
        randomiseTurnOrder,
        transferText,
    } from "../lib/handicap";
    import { recallHandicapInputs, rememberHandicapInputs } from "../lib/storage";

    let inputs = $state(recallHandicapInputs());
    let ready = $state(false);
    let failed = $state(false);

    onMount(() => {
        loadCalculators().then(
            () => (ready = true),
            () => (failed = true),
        );
    });

    // Every change is remembered.
    $effect(() => {
        rememberHandicapInputs($state.snapshot(inputs));
    });

    const result = $derived(ready ? calculateHandicap(inputs) : undefined);
    const playing = $derived(inputs.players.slice(0, inputs.count));

    const COUNTS = Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => i + MIN_PLAYERS);
    const TENTHS = Array.from({ length: 11 }, (_, i) => i);

    function handicapText(tenths: number): string {
        return (tenths / 10).toFixed(1);
    }

    function randomise() {
        inputs = randomiseTurnOrder($state.snapshot(inputs));
    }

    function reset() {
        inputs = structuredClone(DEFAULT_HANDICAP_INPUTS);
    }
</script>

<h1>Handicap</h1>

<div class="page">
    <section class="inputs" aria-label="Inputs">
        <div class="fields">
            <label>
                Difficulty
                <select data-testid="difficulty" bind:value={inputs.difficulty}>
                    {#each DIFFICULTIES as difficulty (difficulty.value)}
                        <option value={difficulty.value}>{difficulty.label}</option>
                    {/each}
                </select>
            </label>
            <label>
                Number of players
                <select data-testid="player-count" bind:value={inputs.count}>
                    {#each COUNTS as count (count)}
                        <option value={count}>{count}</option>
                    {/each}
                </select>
            </label>
        </div>

        <div class="players" role="group" aria-label="Players in turn order">
            <span class="heading" aria-hidden="true"></span>
            <span class="heading" aria-hidden="true">Name</span>
            <span class="heading" aria-hidden="true">Handicap</span>
            <span class="heading in-game-heading" aria-hidden="true">In-game handicap</span>
            {#each playing as player, i (i)}
                <span class="colour">{COLOURS[i]}</span>
                <input
                    type="text"
                    data-testid={`player-name-${i}`}
                    aria-label={`${COLOURS[i]} name`}
                    maxlength={MAX_NAME_LENGTH}
                    bind:value={player.name}
                />
                <select
                    data-testid={`player-handicap-${i}`}
                    aria-label={`${COLOURS[i]} handicap`}
                    value={handicapText(player.handicap)}
                    onchange={(e) => (player.handicap = Math.round(Number(e.currentTarget.value) * 10))}
                >
                    {#each TENTHS as tenths (tenths)}
                        <option value={handicapText(tenths)}>{handicapText(tenths)}</option>
                    {/each}
                </select>
                <select
                    class="in-game"
                    data-testid={`player-in-game-${i}`}
                    aria-label={`${COLOURS[i]} in-game handicap`}
                    bind:value={player.inGameHandicap}
                >
                    {#each IN_GAME_HANDICAPS as option (option.value)}
                        <option value={option.value}>{option.label}</option>
                    {/each}
                </select>
            {/each}
        </div>

        <div class="buttons">
            <button data-testid="randomise" onclick={randomise}>Randomise turn order</button>
            <button data-testid="reset" onclick={reset}>Reset</button>
        </div>
    </section>

    <section class="results" aria-label="Results">
        {#if failed}
            <p class="note">The calculator could not be loaded. Try reloading the page.</p>
        {:else if result}
            {#each result.players as player, i (i)}
                <article data-testid={`result-${i}`}>
                    <h2>{playerHeading(i, inputs)}</h2>
                    <p>Day 1 marketplace: {player.marketplace ? "Yes" : "No"}</p>
                    <p>Starting resources</p>
                    <ul>
                        <li>{player.resources.gold} gold</li>
                        <li>{player.resources.normal} normal resource</li>
                        <li>{player.resources.magic} magic resource</li>
                    </ul>
                    {#each result.transfers.filter((t) => t.from === i) as transfer (transfer.to)}
                        <p data-testid={`transfer-${transfer.from}-${transfer.to}`}>
                            {transferText(transfer, inputs)}
                        </p>
                    {/each}
                </article>
            {/each}
            {#if inputs.difficulty === "impossible"}
                <p class="note">Everyone starts with nothing at Impossible, so nothing is shared.</p>
            {/if}
        {/if}
    </section>
</div>

<p class="credit">Based on the Handicap tool in homm3webtools by Stephen Sheehy.</p>

<style>
    /* Inputs beside the results when there is room, else one column: inputs, then results. */
    .page {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr));
        gap: 24px;
        align-items: start;
    }

    section {
        display: grid;
        gap: 16px;
        min-width: 0;
    }

    /* The players' rows change shape with the room the inputs have, not the window's. */
    .inputs {
        container-type: inline-size;
    }

    .fields {
        display: flex;
        flex-wrap: wrap;
        gap: 16px;
    }

    label {
        display: grid;
        gap: 4px;
        font-size: 13px;
    }

    select,
    input {
        font: inherit;
        padding: 5px 8px;
        border: 1px solid var(--border);
        border-radius: 8px;
        background: var(--surface);
        color: var(--text);
        min-width: 0;
    }

    .players {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr) auto auto;
        gap: 6px 10px;
        align-items: center;
    }

    /* Too narrow for four columns: each in-game handicap goes on its own line, under the name
       and handicap. Its options name it, so its heading is left out. */
    @container (max-width: 420px) {
        .players {
            grid-template-columns: auto minmax(0, 1fr) auto;
        }

        .in-game {
            grid-column: 2 / -1;
        }

        .in-game-heading {
            display: none;
        }
    }

    .heading {
        font-size: 13px;
        color: var(--text-muted);
    }

    .colour {
        font-weight: 600;
    }

    .buttons {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
    }

    article {
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: var(--radius);
        padding: 12px 16px;
        overflow-wrap: anywhere;
    }

    h2 {
        margin: 0 0 6px;
        font-size: 16px;
    }

    article p {
        margin: 4px 0;
    }

    ul {
        margin: 0 0 4px;
        padding-left: 20px;
    }

    .note,
    .credit {
        color: var(--text-muted);
    }

    .credit {
        margin-top: 24px;
        font-size: 13px;
    }
</style>
