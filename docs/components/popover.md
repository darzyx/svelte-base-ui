# Popover

An accessible popup anchored to a button or trigger element, with full Floating UI positioning, focus management, modal/non-modal modes, hover triggers, and detached trigger handles.

## Import

```ts
import { Popover } from 'svelte-base-ui/popover';
```

## Anatomy

```svelte
<Popover.Root>
  <Popover.Trigger>Open</Popover.Trigger>
  <Popover.Portal>
    <Popover.Backdrop />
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

## Detached Triggers & Payloads

```svelte
<script lang="ts">
  import { Popover } from 'svelte-base-ui/popover';

  const handle = Popover.createHandle<string>();
</script>

<Popover.Trigger id="a" {handle} payload="Details A">Open A</Popover.Trigger>
<Popover.Trigger id="b" {handle} payload="Details B">Open B</Popover.Trigger>

<Popover.Root {handle}>
  {#snippet children({ payload })}
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup>
          <Popover.Viewport>{payload}</Popover.Viewport>
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  {/snippet}
</Popover.Root>
```

## Parts

- `Popover.Root`: Manages open state (`bind:open`, `defaultOpen`, `onOpenChange`, `onOpenChangeComplete`), `modal` (`false | true | 'trap-focus'`), `disabled`, `handle`, `bind:triggerId`, and exported `close()` / `unmount()` methods via `bind:this`.
- `Popover.Trigger`: Button trigger with `openOnHover`, `delay`, `closeDelay`, `handle`, `payload`, `disabled`, and `nativeButton`.
- `Popover.Portal`: Moves popup markup into `container` (default `document.body`) with accessible non-modal focus guards and `keepMounted`.
- `Popover.Backdrop`: Optional backdrop element with `data-open`, `data-closed`, `data-starting-style`, `data-ending-style`.
- `Popover.Positioner`: Computes anchor positioning (`side`, `align`, `sideOffset`, `alignOffset`, `collisionBoundary`, `collisionPadding`, `collisionAvoidance`, `sticky`, `arrowPadding`, `anchor`, `positionMethod`, `disableAnchorTracking`) and exposes `--anchor-width`, `--anchor-height`, `--available-width`, `--available-height`, `--positioner-width`, `--positioner-height`, and `--transform-origin`.
- `Popover.Popup`: Focus-managed dialog container with `initialFocus`, `finalFocus`, transition lifecycle attributes, and ARIA wiring.
- `Popover.Arrow`: Positioned arrow indicator with `data-side`, `data-align`, and `data-uncentered`.
- `Popover.Title`: Heading linked via `aria-labelledby`.
- `Popover.Description`: Description linked via `aria-describedby`.
- `Popover.Close`: Button that closes the popover with `REASONS.closePress`.
- `Popover.Viewport`: Content transition container for multi-trigger payload switching.
- `Popover.Handle` / `Popover.createHandle<Payload>()`: Imperative controller (`open(triggerId)`, `close()`, `isOpen`, `activeTriggerId`, `payload`).
