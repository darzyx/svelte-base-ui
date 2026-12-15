# Fieldset

Groups related form controls with a shared legend and cascading `disabled` state.

```svelte
<script lang="ts">
  import { Fieldset } from 'svelte-base-ui/fieldset';
</script>

<Fieldset.Root>
  <Fieldset.Legend>Billing details</Fieldset.Legend>
  <!-- Fields -->
</Fieldset.Root>
```

## Parts

- `Fieldset.Root` (`<fieldset>`): `disabled`
- `Fieldset.Legend` (`<div>`): auto-links `aria-labelledby` on `Fieldset.Root`
