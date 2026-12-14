# DirectionProvider & `useDirection`

Provides text direction (`'ltr' | 'rtl'`) to all descendant components.

```svelte
<script lang="ts">
  import { DirectionProvider, useDirection } from 'svelte-base-ui/direction-provider';
</script>

<DirectionProvider direction="rtl">
  {@render children()}
</DirectionProvider>
```

Call `useDirection()` inside any descendant component to read a reactive `{ readonly current: 'ltr' | 'rtl' }` handle.
