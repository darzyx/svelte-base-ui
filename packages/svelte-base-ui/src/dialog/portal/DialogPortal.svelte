<script lang="ts">
  import FloatingPortal from '../../floating/FloatingPortal.svelte';
  import InternalBackdrop from '../../floating/InternalBackdrop.svelte';
  import { inertValue } from '../../utils/inertValue.js';
  import { setPopupPortalContext } from '../../utils/popups/popupPortalContext.svelte.js';
  import { useDialogRootContext } from '../root/DialogRootContext.svelte.js';
  import { setDialogPortalContext } from './DialogPortalContext.svelte.js';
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

  const portalContext = {
    get keepMounted() {
      return keepMounted;
    },
  };

  setPopupPortalContext(portalContext);
  setDialogPortalContext(portalContext);

  let internalBackdropEl = $state.raw<HTMLDivElement | null | undefined>(null);

  $effect.pre(() => {
    const el = store.mounted && store.modal === true ? (internalBackdropEl ?? null) : null;
    store.setInternalBackdropElement(el);
    return () => {
      if (store.internalBackdropElement === el && el !== null) {
        store.setInternalBackdropElement(null);
      }
    };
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
    {#if store.mounted && store.modal === true}
      <InternalBackdrop bind:ref={internalBackdropEl} inert={inertValue(!store.open)} />
    {/if}
    {@render children?.()}
  </FloatingPortal>
{/if}
