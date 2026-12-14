# Number Field

A numeric input with locale-aware formatting and parsing, increment/decrement stepper buttons with press-and-hold auto-repeat, wheel stepping, and pointer-lock scrubbing.

## Import

```ts
import { NumberField } from 'svelte-base-ui/number-field';
```

## Anatomy

```svelte
<NumberField.Root id="qty" defaultValue={10} min={0} max={100}>
  <NumberField.ScrubArea>
    <label for="qty">Quantity</label>
    <NumberField.ScrubAreaCursor />
  </NumberField.ScrubArea>
  <NumberField.Group>
    <NumberField.Decrement>-</NumberField.Decrement>
    <NumberField.Input />
    <NumberField.Increment>+</NumberField.Increment>
  </NumberField.Group>
</NumberField.Root>
```

## Key Features

- Parses ASCII, Arabic-Indic, Persian, fullwidth, and Han numerals plus `Intl.NumberFormat` currency, unit, and percentage formats.
- Supports `smallStep` (`Alt`), `step`, `largeStep` (`Shift`), `snapOnStep`, `allowWheelScrub`, and `allowOutOfRange`.
- Integrates with `Field.Root` and `Form` via a hidden `<input type="number">`.
