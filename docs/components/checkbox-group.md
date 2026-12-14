# Checkbox Group

Provides shared state, parent/indeterminate selection, and `Field` integration to a series of checkboxes.

## Anatomy

```svelte
<script lang="ts">
  import { CheckboxGroup } from 'svelte-base-ui/checkbox-group';
  import { Checkbox } from 'svelte-base-ui/checkbox';
</script>

<CheckboxGroup defaultValue={['a']} allValues={['a', 'b']}>
  <Checkbox.Root parent><Checkbox.Indicator /></Checkbox.Root>
  <Checkbox.Root value="a"><Checkbox.Indicator /></Checkbox.Root>
  <Checkbox.Root value="b"><Checkbox.Indicator /></Checkbox.Root>
</CheckboxGroup>
```

## API

- `value` (`$bindable<string[]>`), `defaultValue`, `onValueChange(value, eventDetails)`
- `allValues?: string[]` — enables parent checkbox cycling (`mixed` → `all` → `none` → `mixed`) while preserving disabled children and setting `aria-controls`.
- `disabled?: boolean`
- Standard Base UI props: `class`, `style`, `render`, `bind:ref`.
