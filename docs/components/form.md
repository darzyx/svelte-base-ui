# Form

A native `<form>` element with consolidated validation, external error integration, and focus-first-invalid behavior.

```svelte
<script lang="ts">
  import { Form } from 'svelte-base-ui/form';
  let form: ReturnType<typeof Form>;
</script>

<Form bind:this={form} onFormSubmit={(values) => console.log(values)}>
  <!-- Fields -->
</Form>
```

## Props & Methods

- `validationMode`: `'onSubmit' | 'onBlur' | 'onChange'` (default `'onSubmit'`)
- `errors`: `Record<string, string | string[]>`
- `onFormSubmit`: `(formValues, eventDetails) => void`
- Imperative via `bind:this`: `form.validate(fieldName?: string)`
