# Progress

Displays task completion status (`role="progressbar"`) with accessible formatting and indeterminate state support.

```svelte
<script lang="ts">
  import { Progress } from 'svelte-base-ui/progress';
</script>

<Progress.Root value={65}>
  <Progress.Label>Uploading</Progress.Label>
  <Progress.Value />
  <Progress.Track>
    <Progress.Indicator />
  </Progress.Track>
</Progress.Root>
```

## Parts

- `Progress.Root`: `value: number | null`, `min` (`0`), `max` (`100`), `format`, `locale`, `getAriaValueText`
- `Progress.Label`, `Progress.Track`, `Progress.Indicator`, `Progress.Value` (supports `{#snippet children(formattedValue, value)}`)

## Data Attributes

- `data-indeterminate`, `data-progressing`, `data-complete`
