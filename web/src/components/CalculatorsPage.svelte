<script lang="ts">
    import HandicapCalculator from "./HandicapCalculator.svelte";
    import { routeHash } from "../lib/router.svelte";

    let { calculator }: { calculator?: string } = $props();

    /** The built calculators. An unknown address shows this list. */
    const CALCULATORS = [
        {
            id: "handicap",
            name: "Handicap",
            about: "Each player's starting resources from their handicap, and the transfers between players.",
        },
    ];
</script>

{#if calculator === "handicap"}
    <HandicapCalculator />
{:else}
    <h1>Calculators</h1>
    <ul>
        {#each CALCULATORS as entry (entry.id)}
            <li>
                <a href={routeHash({ page: "calculators", calculator: entry.id })}>{entry.name}</a>
                <p>{entry.about}</p>
            </li>
        {/each}
    </ul>
{/if}

<style>
    ul {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        gap: 12px;
        max-width: 640px;
    }

    li {
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: var(--radius);
        padding: 12px 16px;
    }

    a {
        font-weight: 600;
        color: var(--accent);
    }

    p {
        margin: 4px 0 0;
        color: var(--text-muted);
    }
</style>
