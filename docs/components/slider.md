# Slider

An accessible range slider supporting single and multi-thumb values, keyboard stepping, pointer dragging, RTL, vertical orientation, and form integration.

## Import

```ts
import { Slider } from 'svelte-base-ui/slider';
```

## Anatomy

```svelte
<Slider.Root defaultValue={50}>
  <Slider.Label>Volume</Slider.Label>
  <Slider.Value />
  <Slider.Control>
    <Slider.Track>
      <Slider.Indicator />
      <Slider.Thumb />
    </Slider.Track>
  </Slider.Control>
</Slider.Root>
```

## Key Features

- Supports single numeric values or range arrays (`defaultValue={[20, 80]}`).
- Full keyboard control (`Arrow*`, `Shift+Arrow*`, `PageUp`, `PageDown`, `Home`, `End`) with RTL mirroring.
- `thumbCollisionBehavior`: `'push'`, `'swap'`, or `'none'` with `minStepsBetweenValues`.
- Integrates with `Field.Root` and `Form` via native hidden `<input type="range">` elements.
