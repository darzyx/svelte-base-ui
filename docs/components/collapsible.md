# Collapsible

An interactive component that expands and collapses a panel with measured CSS custom properties (`--collapsible-panel-height`, `--collapsible-panel-width`) and `hidden="until-found"` find-in-page support.

## Anatomy

```svelte
<script lang="ts">
  import { Collapsible } from 'svelte-base-ui/collapsible';
</script>

<Collapsible.Root>
  <Collapsible.Trigger>Toggle</Collapsible.Trigger>
  <Collapsible.Panel>Content</Collapsible.Panel>
</Collapsible.Root>
```

## Parts

- `Collapsible.Root`: `open` (`$bindable`), `defaultOpen`, `onOpenChange`, `disabled`
- `Collapsible.Trigger`: `disabled`, `nativeButton`, `data-panel-open`
- `Collapsible.Panel`: `keepMounted`, `hiddenUntilFound`, `--collapsible-panel-height`, `--collapsible-panel-width`
