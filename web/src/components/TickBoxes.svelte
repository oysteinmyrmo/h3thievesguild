<script lang="ts">
    /** A row of checkbox chips, such as the resources to add up or the artifact classes to show. */
    let {
        label,
        items,
        ticked,
        testid,
        onchange,
    }: {
        /** What the boxes choose, for screen readers. */
        label: string;
        /** The boxes in order, each with a picture when `icon` is given. */
        items: { id: string; name: string; icon?: string }[];
        ticked: readonly string[];
        /** Each box's test ID is `${testid}-${id}`. */
        testid: string;
        /** The ticked IDs after a change, in the order of `items`. */
        onchange: (ticked: string[]) => void;
    } = $props();

    /** Tick or untick one box, keeping the choice in the order of the items. */
    function toggle(id: string, on: boolean) {
        onchange(items.map((i) => i.id).filter((i) => (i === id ? on : ticked.includes(i))));
    }
</script>

<div class="picker" role="group" aria-label={label}>
    {#each items as item (item.id)}
        {@const on = ticked.includes(item.id)}
        <label class="chip" class:ticked={on}>
            <input
                type="checkbox"
                data-testid={`${testid}-${item.id}`}
                checked={on}
                onchange={(e) => toggle(item.id, e.currentTarget.checked)}
            />
            {#if item.icon}
                <img src={item.icon} alt="" width="32" height="32" />
            {/if}
            <span>{item.name}</span>
        </label>
    {/each}
</div>

<style>
    /* One chip per box, wrapping onto more lines on narrow screens. */
    .picker {
        display: flex;
        flex: none;
        flex-wrap: wrap;
        gap: 8px;
    }

    .chip {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 2px 10px 2px 8px;
        border: 1px solid var(--border);
        border-radius: 999px;
        background: var(--surface);
        color: var(--text-muted);
        cursor: pointer;
        user-select: none;
    }

    .chip.ticked {
        border-color: var(--accent);
        color: var(--text);
    }

    .chip:focus-within {
        outline: 2px solid var(--accent);
        outline-offset: 1px;
    }

    input {
        margin: 0;
        accent-color: var(--accent);
    }

    img {
        display: block;
        width: 32px;
        height: 32px;
        /* The pictures are not square: fit them in without stretching. */
        object-fit: contain;
    }

    /* An unticked box's picture is faded, so the ticked ones stand out. */
    .chip:not(.ticked) img {
        opacity: 0.45;
    }
</style>
