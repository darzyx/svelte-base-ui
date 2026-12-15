# Meter

Displays a scalar measurement within a known range (`role="meter"`).

```svelte
<script lang="ts">
  import { Meter } from 'svelte-base-ui/meter';
</script>

<Meter.Root value={42} min={0} max={100}>
  <Meter.Label>Storage used</Meter.Label>
  <Meter.Value />
  <Meter.Track>
    <Meter.Indicator />
  </Meter.Track>
</Meter.Root>
```

## Parts

- `Meter.Root`: `value: number`, `min` (`0`), `max` (`100`), `format`, `locale`, `getAriaValueText`
- `Meter.Label`, `Meter.Track`, `Meter.Indicator`, `Meter.Value` (supports `{#snippet children(formattedValue, value)}`)
