<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import { Tooltip, type TooltipPositionerProps } from '../index.js';

  const _invalidPositionerProps: TooltipPositionerProps = {
    // @ts-expect-error - `keepMounted` should not be available
    keepMounted: true,
  };
  void _invalidPositionerProps;

  const _invalidPositionerComponentProps: ComponentProps<typeof Tooltip.Positioner> = {
    // @ts-expect-error - `keepMounted` should not be available
    keepMounted: true,
  };
  void _invalidPositionerComponentProps;
</script>

<Tooltip.Positioner />
