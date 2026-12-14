# Tooltip

A popup that appears when an element is hovered or focused, showing a hint for sighted users and linking via `aria-describedby`.

## Import

```ts
import { Tooltip } from 'svelte-base-ui/tooltip';
```

## Anatomy

```svelte
<Tooltip.Provider>
  <Tooltip.Root>
    <Tooltip.Trigger>Hover me</Tooltip.Trigger>
    <Tooltip.Portal>
      <Tooltip.Positioner side="top" sideOffset={8}>
        <Tooltip.Popup>
          <Tooltip.Arrow />
          Helpful description
        </Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  </Tooltip.Root>
</Tooltip.Provider>
```

## Parts

- `Tooltip.Provider`: Coordinates shared `delay`, `closeDelay`, and `timeout` across sibling tooltips for instant switching.
- `Tooltip.Root`: Manages `bind:open`, `defaultOpen`, `onOpenChange`, `onOpenChangeComplete`, `disabled`, `disableHoverablePopup`, `trackCursorAxis`, `handle`, `bind:triggerId`, and exported `close()`/`unmount()`.
- `Tooltip.Trigger`: Renders a `<button>` with `aria-describedby`, hover/focus listeners, `delay`, `closeDelay`, `handle`, and `payload`.
- `Tooltip.Portal`: Portals content into `container` (default `document.body`) with `keepMounted`.
- `Tooltip.Positioner`: Anchored Floating UI positioner (default `side="top"`).
- `Tooltip.Popup`: `role="tooltip"` container with transition attributes.
- `Tooltip.Arrow`: Positioned arrow indicator.
- `Tooltip.Viewport`: Multi-trigger payload transition wrapper.
- `Tooltip.Handle` / `Tooltip.createHandle<Payload>()`: Detached trigger controller.
