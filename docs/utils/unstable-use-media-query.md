# `useMediaQuery` (`svelte-base-ui/unstable-use-media-query`)

Reactive CSS media query helper built on Svelte 5's `MediaQuery` from `svelte/reactivity`.

```svelte
<script lang="ts">
  import { useMediaQuery } from 'svelte-base-ui/unstable-use-media-query';

  const isMobile = useMediaQuery('(max-width: 768px)');
</script>

{#if isMobile.current}
  <p>Mobile layout</p>
{/if}
```
