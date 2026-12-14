# Scroll Area

A native-scrolling container with custom overlay scrollbars, overflow edge data attributes, thumb dragging, and CSS custom properties for overflow fades.

## Import

```ts
import { ScrollArea } from 'svelte-base-ui/scroll-area';
```

## Anatomy

```svelte
<ScrollArea.Root>
  <ScrollArea.Viewport>
    <ScrollArea.Content>
      <!-- Scrollable content -->
    </ScrollArea.Content>
  </ScrollArea.Viewport>
  <ScrollArea.Scrollbar orientation="vertical">
    <ScrollArea.Thumb />
  </ScrollArea.Scrollbar>
  <ScrollArea.Corner />
</ScrollArea.Root>
```

## Key Features

- Native scroll physics with hidden native scrollbars and custom pointer-draggable thumbs.
- Exposes `data-has-overflow-x/y`, `data-overflow-x/y-start/end`, `data-scrolling`, and `data-hovering`.
- Publishes `--scroll-area-overflow-*`, `--scroll-area-thumb-width/height`, and `--scroll-area-corner-width/height`.
