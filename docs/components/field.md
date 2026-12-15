# Field

Coordinates labeling, descriptions, validation state, and error messages for form controls.

```svelte
<script lang="ts">
  import { Field } from 'svelte-base-ui/field';
</script>

<Field.Root name="email">
  <Field.Label>Email</Field.Label>
  <Field.Control type="email" required />
  <Field.Description>We will never share your email.</Field.Description>
  <Field.Error match="valueMissing">Email is required</Field.Error>
</Field.Root>
```

## Parts

- `Field.Root` (`<div>`): `name`, `disabled`, `validate`, `validationMode`, `validationDebounceTime`, `invalid`, `dirty`, `touched`, imperative `validate()` via `bind:this`
- `Field.Label` (`<label>` or `<div>` with `nativeLabel={false}`)
- `Field.Control` (`<input>`): `bind:value`, `defaultValue`, `onValueChange`
- `Field.Description` (`<p>`)
- `Field.Error` (`<div>`): `match`, `forceShow`
- `Field.Validity`: `{#snippet children(validityState)}` receiving `FieldValidityState` (`validity` combining native/custom + external `invalid`, `error`, `errors`, `value`, `initialValue`, `transitionStatus`)
- `Field.Item`: nested `LabelableProvider` for grouped controls

## Data Attributes

`data-valid`, `data-invalid`, `data-touched`, `data-dirty`, `data-filled`, `data-focused`, `data-disabled`
