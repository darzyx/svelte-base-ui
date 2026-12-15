# Switch

A control that indicates whether a setting is on or off.

## Anatomy

```svelte
<script lang="ts">
  import { Switch } from 'svelte-base-ui/switch';
</script>

<Switch.Root>
  <Switch.Thumb />
</Switch.Root>
```

## Features

- Renders a `<span>` with `role="switch"` and a visually hidden `<input type="checkbox">` for native form submission and `<label>` association.
- Full keyboard support (`Space` and `Enter`), forwarding modifier keys (`shiftKey`, `ctrlKey`, `altKey`, `metaKey`) in `eventDetails.event`.
- Supports uncontrolled (`defaultChecked`), controlled (`checked` + `onCheckedChange`), and two-way binding (`bind:checked`), with state cancellation via `eventDetails.cancel()`.
- Supports `uncheckedValue` for submitting a value when off, `readOnly`, `disabled`, `required`, `nativeButton`, and `Field.Root` integration.

## Props

### `Switch.Root`

| Prop              | Type                                                                     | Default | Description                                                                                    |
| ----------------- | ------------------------------------------------------------------------ | ------- | ---------------------------------------------------------------------------------------------- |
| `checked`         | `boolean` (bindable)                                                     | —       | Controlled or two-way bound checked state (`bind:checked`).                                    |
| `defaultChecked`  | `boolean`                                                                | `false` | Initial checked state when uncontrolled.                                                       |
| `onCheckedChange` | `(checked: boolean, eventDetails: SwitchRootChangeEventDetails) => void` | —       | Callback fired when checked state changes. Call `eventDetails.cancel()` to prevent the update. |
| `disabled`        | `boolean`                                                                | `false` | Ignores user interaction and sets `aria-disabled="true"`.                                      |
| `readOnly`        | `boolean`                                                                | `false` | Prevents toggling while remaining focusable (`aria-readonly="true"`).                          |
| `required`        | `boolean`                                                                | `false` | Marks the control required (`aria-required="true"`).                                           |
| `name`            | `string`                                                                 | —       | Name submitted with a form.                                                                    |
| `value`           | `string`                                                                 | —       | Value submitted when checked (defaults to native `"on"`).                                      |
| `uncheckedValue`  | `string`                                                                 | —       | Value submitted via hidden input when unchecked.                                               |
| `form`            | `string`                                                                 | —       | Associates the hidden input with an external `<form id="...">`.                                |
| `nativeButton`    | `boolean`                                                                | `false` | Set `true` when rendering a native `<button>` via `render`.                                    |
| `inputRef`        | `HTMLInputElement \| null` (bindable)                                    | —       | Reference to the visually hidden `<input type="checkbox">`.                                    |
| `ref`             | `HTMLElement \| null` (bindable)                                         | —       | Reference to the rendered root element.                                                        |
| `render`          | `Snippet<[props, SwitchRootState]>`                                      | —       | Custom element renderer. Spread `{...props}` on your element.                                  |
| `class`           | `ClassValue \| ((state: SwitchRootState) => ClassValue)`                 | —       | CSS class or state callback.                                                                   |
| `style`           | `StyleValue \| ((state: SwitchRootState) => StyleValue)`                 | —       | Inline style or state callback.                                                                |

### `Switch.Thumb`

Inherits `SwitchRootState` via context and accepts `ref`, `render`, `class`, `style`, and standard `<span>` attributes.

## Data Attributes

Applied to both `Switch.Root` and `Switch.Thumb`:

- `data-checked` — Present when checked.
- `data-unchecked` — Present when unchecked.
- `data-disabled` — Present when disabled.
- `data-readonly` — Present when read-only.
- `data-required` — Present when required.
- `data-valid` / `data-invalid` / `data-touched` / `data-dirty` / `data-filled` / `data-focused` — Present when used inside `Field.Root`.
