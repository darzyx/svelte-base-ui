<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import { Popover } from '../../index.js';

  // @ts-expect-error - `keepMounted` should not be available
  const invalidKeepMounted: ComponentProps<typeof Popover.Positioner> = { keepMounted: true };
  void invalidKeepMounted;
</script>
