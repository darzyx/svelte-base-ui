<script lang="ts">
  import { useToolbarRootContext } from '../ToolbarRootContext.svelte.js';

  const context = useToolbarRootContext(true);
</script>

<span>{context?.orientation ?? 'outside'}</span>
