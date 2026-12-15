<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import { PreviewCard } from '../../index.js';

  // @ts-expect-error - `keepMounted` should not be available
  const invalidKeepMounted: ComponentProps<typeof PreviewCard.Positioner> = { keepMounted: true };
  void invalidKeepMounted;
</script>
