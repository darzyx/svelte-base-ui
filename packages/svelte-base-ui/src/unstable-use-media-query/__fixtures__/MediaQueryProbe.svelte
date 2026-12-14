<script lang="ts">
  import { untrack } from 'svelte';
  import { useMediaQuery, type UseMediaQueryOptions } from '../index.js';

  let { query, options = {} }: { query: string; options?: UseMediaQueryOptions } = $props();

  const matches = useMediaQuery(
    () => query,
    untrack(() => options),
  );
</script>

<span data-testid="result">{String(matches.current)}</span>
