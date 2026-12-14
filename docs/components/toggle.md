# Toggle

A two-state pressed button that can be used standalone or inside a `ToggleGroup`.

## Anatomy

```svelte
<script lang="ts">
  import { Toggle } from 'svelte-base-ui/toggle';
</script>

<Toggle defaultPressed>Bold</Toggle>
```

## API

- `pressed` (`$bindable<boolean>`), `defaultPressed`, `onPressedChange(pressed, eventDetails)`
- `value`, `disabled`, `nativeButton`
