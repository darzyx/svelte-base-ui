# Separator

An accessible separator element (`role="separator"`).

```svelte
<script lang="ts">
  import { Separator } from 'svelte-base-ui/separator';
</script>

<Separator orientation="horizontal" />
<Separator orientation="vertical" />
```

## Props

- `orientation`: `'horizontal' | 'vertical'` (default `'horizontal'`)
- `render`, `class`, `style`, `ref` (`bind:ref`), standard `<div>` attributes.

## Data Attributes

- `data-orientation="horizontal" | "vertical"`
