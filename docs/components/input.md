# Input

A native `<input>` element integrated with `Field.Root` and `Form`.

```svelte
<script lang="ts">
  import { Input } from 'svelte-base-ui/input';
  let value = $state('');
</script>

<Input bind:value placeholder="Search…" />
```

Supports all `Field.Control` props (`bind:value`, `defaultValue`, `onValueChange`, `render`, `class`, `style`, `bind:ref`).
