<script lang="ts">
  import FloatingPortal from '../../floating/FloatingPortal.svelte';
  import { usePopoverRootContext } from '../root/PopoverRootContext.svelte.js';
  import type { PopoverPortalProps } from '../types.js';

  let {
    container,
    keepMounted = false,
    class: classProp,
    style: styleProp,
    children,
  }: PopoverPortalProps = $props();

  const store = usePopoverRootContext();
  const shouldRender = $derived(store.mounted || keepMounted);
</script>

{#if shouldRender}
  <FloatingPortal {container} class={classProp} style={styleProp}>
    {@render children?.()}
  </FloatingPortal>
{/if}
