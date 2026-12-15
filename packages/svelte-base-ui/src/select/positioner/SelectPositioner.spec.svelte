<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import { Select } from '../../index.js';

  // @ts-expect-error - `keepMounted` should not be available
  const invalidKeepMounted: ComponentProps<typeof Select.Positioner> = { keepMounted: true };
  void invalidKeepMounted;
</script>
