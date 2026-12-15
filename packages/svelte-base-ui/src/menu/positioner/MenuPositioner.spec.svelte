<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import { Menu, type MenuPositionerProps } from '../index.js';

  const invalidComponentProps: ComponentProps<typeof Menu.Positioner> = {
    // @ts-expect-error - `keepMounted` should not be available
    keepMounted: true,
  };

  const invalidExportedProps: MenuPositionerProps = {
    // @ts-expect-error - `keepMounted` should not be available
    keepMounted: true,
  };

  void invalidComponentProps;
  void invalidExportedProps;
</script>

<Menu.Positioner />
