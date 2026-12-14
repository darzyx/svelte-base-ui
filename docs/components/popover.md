# Popover

An accessible popup anchored to a trigger element.

> **Status:** Initial vertical-slice implementation (Phase 1 spike); full hover/focus-manager/detached-trigger/viewport parity completes in Phases 3–4.

## Anatomy

```svelte
<script lang="ts">
  import { Popover } from 'svelte-base-ui/popover';
</script>

<Popover.Root>
  <Popover.Trigger>Open</Popover.Trigger>
  <Popover.Portal>
    <Popover.Positioner side="bottom" sideOffset={8}>
      <Popover.Popup>
        <Popover.Arrow />
        <Popover.Title>Notifications</Popover.Title>
        <Popover.Description>You are all caught up.</Popover.Description>
        <Popover.Close>Close</Popover.Close>
      </Popover.Popup>
    </Popover.Positioner>
  </Popover.Portal>
</Popover.Root>
```

## Imperative Actions (`bind:this`)

```svelte
<script lang="ts">
  import { Popover } from 'svelte-base-ui/popover';
  let popover: ReturnType<typeof Popover.Root>;
</script>

<Popover.Root bind:this={popover}>...</Popover.Root>
<button onclick={() => popover.close()}>Close</button>
```

## CSS Custom Properties (`Popover.Positioner`)

- `--anchor-width`
- `--anchor-height`
- `--available-width`
- `--available-height`
- `--transform-origin`

## Data Attributes

- `Popover.Trigger`: `data-popup-open`, `data-disabled`
- `Popover.Positioner`: `data-open`, `data-closed`, `data-side`, `data-align`, `data-anchor-hidden`
- `Popover.Popup`: `data-open`, `data-closed`, `data-side`, `data-align`, `data-starting-style`, `data-ending-style`
- `Popover.Arrow`: `data-open`, `data-closed`, `data-side`, `data-align`, `data-uncentered`
