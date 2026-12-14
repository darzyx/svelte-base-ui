# Toggle Group

Provides shared single- or multi-select state and roving keyboard navigation for a series of `Toggle` buttons. Automatically shares roving focus when placed inside a `Toolbar.Root`.

## Anatomy

```svelte
<script lang="ts">
  import { ToggleGroup } from 'svelte-base-ui/toggle-group';
  import { Toggle } from 'svelte-base-ui/toggle';
</script>

<ToggleGroup defaultValue={['left']}>
  <Toggle value="left">Left</Toggle>
  <Toggle value="center">Center</Toggle>
  <Toggle value="right">Right</Toggle>
</ToggleGroup>
```

## API

- `value` (`$bindable<readonly Value[]>`), `defaultValue`, `onValueChange(groupValue, eventDetails)`
- `multiple`, `orientation`, `loopFocus`, `disabled`
