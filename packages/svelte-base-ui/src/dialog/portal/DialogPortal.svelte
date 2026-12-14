<script lang="ts">
  import FloatingPortal from '../../floating/FloatingPortal.svelte';
  import InternalBackdrop from '../../floating/InternalBackdrop.svelte';
  import { inertValue } from '../../utils/inertValue.js';
  import { setPopupPortalContext } from '../../utils/popups/popupPortalContext.svelte.js';
  import { useDialogRootContext } from '../root/DialogRootContext.svelte.js';
  import type { DialogPortalProps } from '../types.js';

  let {
    container,
    keepMounted = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: DialogPortalProps = $props();

  const store = useDialogRootContext();

  setPopupPortalContext({
    get keepMounted() {
      return keepMounted;
    },
  });

  const shouldRender = $derived(store.mounted || keepMounted);
</script>

{#if shouldRender}
  <FloatingPortal
    {container}
    class={classProp}
    style={styleProp}
    {render}
    bind:ref
    {...restProps}
  >
    {#if store.mounted && store.modal === true && !store.nested}
      <InternalBackdrop inert={inertValue(!store.open)} />
    {/if}
    {@render children?.()}
  </FloatingPortal>
{/if}
