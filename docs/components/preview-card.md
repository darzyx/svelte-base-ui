# Preview Card

A popup that appears when a link is hovered or focused, showing a preview for sighted users.

## Import

```ts
import { PreviewCard } from 'svelte-base-ui/preview-card';
```

## Anatomy

```svelte
<PreviewCard.Root>
  <PreviewCard.Trigger href="https://example.com">Read article</PreviewCard.Trigger>
  <PreviewCard.Portal>
    <PreviewCard.Backdrop />
    <PreviewCard.Positioner side="bottom" sideOffset={8}>
      <PreviewCard.Popup>
        <PreviewCard.Arrow />
        Preview content
      </PreviewCard.Popup>
    </PreviewCard.Positioner>
  </PreviewCard.Portal>
</PreviewCard.Root>
```

## Parts

- `PreviewCard.Root`, `PreviewCard.Trigger` (renders `<a>`), `PreviewCard.Portal`, `PreviewCard.Backdrop`, `PreviewCard.Positioner`, `PreviewCard.Popup`, `PreviewCard.Arrow`, `PreviewCard.Viewport`, `PreviewCard.Handle` / `PreviewCard.createHandle<Payload>()`.
