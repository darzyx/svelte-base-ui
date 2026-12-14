<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Portal, type PortalContainer } from '../../internals/portal/index.js';
  import { usePopoverRootContext } from '../root/PopoverRootContext.svelte.js';

  export interface PopoverPortalProps {
    container?: PortalContainer;
    keepMounted?: boolean | undefined;
    ref?: HTMLDivElement | null | undefined;
    children?: Snippet | undefined;
  }

  let {
    container,
    keepMounted = false,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
  }: PopoverPortalProps = $props();

  const root = usePopoverRootContext();
  const shouldRender = $derived(root.mounted || keepMounted);
</script>

{#if shouldRender}
  <Portal {container} bind:ref>
    {@render children?.()}
  </Portal>
{/if}
