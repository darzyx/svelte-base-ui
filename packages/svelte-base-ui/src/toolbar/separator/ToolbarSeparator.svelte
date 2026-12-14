<script lang="ts">
  import { Separator } from '../../separator/index.js';
  import { useToolbarRootContext } from '../root/ToolbarRootContext.svelte.js';
  import type { ToolbarSeparatorProps } from '../types.js';

  let {
    orientation: orientationProp,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: ToolbarSeparatorProps = $props();

  const root = useToolbarRootContext();
  const orientation = $derived(
    orientationProp ?? (root.orientation === 'vertical' ? 'horizontal' : 'vertical'),
  );
</script>

<Separator {orientation} bind:ref {...restProps}>
  {@render children?.()}
</Separator>
