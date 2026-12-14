# Radio Group

Provides shared state, arrow-key roving focus, and `Field`/`Form` integration to a series of radio buttons.

## Anatomy

```svelte
<script lang="ts">
  import { RadioGroup } from 'svelte-base-ui/radio-group';
  import { Radio } from 'svelte-base-ui/radio';
</script>

<RadioGroup name="fruit" defaultValue="apple">
  <Radio.Root value="apple"><Radio.Indicator /></Radio.Root>
  <Radio.Root value="cherry"><Radio.Indicator /></Radio.Root>
</RadioGroup>
```

## API

- `value` (`$bindable<Value>`), `defaultValue`, `onValueChange(value, eventDetails)`
- `disabled`, `readOnly`, `required`, `name`, `form`, `bind:inputRef`
- Standard Base UI props: `class`, `style`, `render`, `bind:ref`.
