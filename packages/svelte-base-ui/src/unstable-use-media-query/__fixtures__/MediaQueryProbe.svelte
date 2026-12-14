<script lang="ts">
  import { useMediaQuery, type UseMediaQueryOptions } from '../index.js';

  let { query, options = {} }: { query: string; options?: UseMediaQueryOptions } = $props();

  const matches = $derived(useMediaQuery(query, options));
</script>

<span data-testid="result">{String(matches.current)}</span>
