# Checkbox

An accessible checkbox control with indeterminate support, parent group coordination, form submission, and exit transitions on the indicator.

## Anatomy

```svelte
<script lang="ts">
  import { Checkbox } from 'svelte-base-ui/checkbox';
</script>

<Checkbox.Root name="terms" defaultChecked>
  <Checkbox.Indicator>✓</Checkbox.Indicator>
</Checkbox.Root>
```

## Parts

- `Checkbox.Root`: `checked` (`$bindable`), `defaultChecked`, `onCheckedChange`, `indeterminate`, `parent`, `disabled`, `readOnly`, `required`, `name`, `form`, `value`, `uncheckedValue`, `nativeButton`, `bind:inputRef`.
- `Checkbox.Indicator`: `keepMounted`, `data-starting-style` / `data-ending-style` transition attributes.
