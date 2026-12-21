<script lang="ts">
    import { game } from "../lib/game.svelte";
    import { COMPOSITION_ORDERS, COMPOSITION_TOPS } from "../lib/options";
</script>

<!-- Remembered with the chart options. Neither changes the day shown. -->
<div class="composition-options" role="group" aria-label="Army composition options">
    <label>
        <span>Show</span>
        <select
            data-testid="composition-top"
            value={String(game.options.compositionTop)}
            onchange={(e) => {
                const chosen = COMPOSITION_TOPS.find((t) => String(t.value) === e.currentTarget.value);
                if (chosen) {
                    game.setOptions({ compositionTop: chosen.value });
                }
            }}
        >
            {#each COMPOSITION_TOPS as top (top.value)}
                <option value={String(top.value)}>{top.label}</option>
            {/each}
        </select>
    </label>
    <label>
        <span>Order by</span>
        <select
            data-testid="composition-order"
            value={game.options.compositionOrder}
            onchange={(e) => {
                const chosen = COMPOSITION_ORDERS.find((o) => o.value === e.currentTarget.value);
                if (chosen) {
                    game.setOptions({ compositionOrder: chosen.value });
                }
            }}
        >
            {#each COMPOSITION_ORDERS as order (order.value)}
                <option value={order.value}>{order.label}</option>
            {/each}
        </select>
    </label>
</div>

<style>
    .composition-options {
        display: flex;
        flex-wrap: wrap;
        gap: 8px 16px;
        font-size: 13px;
    }

    label {
        display: inline-flex;
        align-items: center;
        gap: 6px;
    }

    select {
        font: inherit;
        padding: 5px 8px;
        border: 1px solid var(--border);
        border-radius: 8px;
        background: var(--surface);
        color: var(--text);
    }
</style>
