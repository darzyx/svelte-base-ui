# Accordion

A vertically stacked set of collapsible sections built on the same animation and `hiddenUntilFound` engine as `Collapsible`.

## Anatomy

```svelte
<script lang="ts">
  import { Accordion } from 'svelte-base-ui/accordion';
</script>

<Accordion.Root defaultValue={['item-1']}>
  <Accordion.Item value="item-1">
    <Accordion.Header>
      <Accordion.Trigger>Section 1</Accordion.Trigger>
    </Accordion.Header>
    <Accordion.Panel>Content 1</Accordion.Panel>
  </Accordion.Item>
</Accordion.Root>
```

## Parts

- `Accordion.Root`: `value` (`$bindable`), `defaultValue`, `onValueChange`, `multiple`, `disabled`, `keepMounted`, `hiddenUntilFound`, `orientation`
- `Accordion.Item`: `value`, `disabled`, `onOpenChange`
- `Accordion.Header`: renders `<h3>`
- `Accordion.Trigger`: `disabled`, `nativeButton`, `data-panel-open`
- `Accordion.Panel`: `keepMounted`, `hiddenUntilFound`, `--accordion-panel-height`, `--accordion-panel-width`, `role="region"`
