# Forms & Validation

Every form control (`Input`, `Switch`, `Checkbox`, `CheckboxGroup`, `RadioGroup`, `Slider`, `NumberField`, `OTPField`, `Select`, `Combobox`, `Autocomplete`) integrates seamlessly with native HTML `<form>` submission, `<Field.Root>`, `<Fieldset.Root>`, and `<Form>`:

```svelte
<script lang="ts">
  import { Form } from 'svelte-base-ui/form';
  import { Field } from 'svelte-base-ui/field';
  import { Input } from 'svelte-base-ui/input';
  import { Switch } from 'svelte-base-ui/switch';
  import { Button } from 'svelte-base-ui/button';

  let errors = $state<Record<string, string | string[]>>({});
</script>

<Form {errors} onFormSubmit={(values) => console.log(values)}>
  <Field.Root name="email">
    <Field.Label>Email</Field.Label>
    <Input type="email" required />
    <Field.Error />
  </Field.Root>

  <Field.Root name="newsletter">
    <Field.Label>Subscribe</Field.Label>
    <Switch.Root defaultChecked>
      <Switch.Thumb />
    </Switch.Root>
  </Field.Root>

  <Button type="submit">Save</Button>
</Form>
```

## Validation Modes & Rejected Writes

- `<Field.Root>` supports `validationMode="onSubmit" | "onBlur" | "onChange"`, custom synchronous/async `validate` functions, and `validationDebounceTime`.
- Hidden native form inputs stay synchronized even when a controlled or locked binding cancels a change, preventing native `FormData` from ever diverging from visible UI state.
