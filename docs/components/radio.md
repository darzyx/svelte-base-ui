# Radio

Represents an individual radio button within a `RadioGroup`.

## Anatomy

```svelte
<script lang="ts">
  import { Radio } from 'svelte-base-ui/radio';
</script>

<Radio.Root value="option-a">
  <Radio.Indicator />
</Radio.Root>
```

## Parts

- `Radio.Root`: `value`, `disabled`, `readOnly`, `required`, `nativeButton`, `bind:inputRef`.
- `Radio.Indicator`: `keepMounted`, transition status attributes (`data-starting-style`, `data-ending-style`).
