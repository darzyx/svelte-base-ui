<script lang="ts">
  import FloatingPortal from '../../floating/FloatingPortal.svelte';
  import { setPopupPortalContext } from '../../utils/popups/popupPortalContext.svelte.js';
  import { useMenubarContext } from '../../menubar/MenubarContext.svelte.js';
  import { useMenuRootContext } from '../MenuContext.svelte.js';
  import type { MenuPortalProps } from '../types.js';

  let {
    container,
    keepMounted = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: MenuPortalProps = $props();

  const store = useMenuRootContext();
  const menubar = useMenubarContext(true);

  setPopupPortalContext({
    get keepMounted() {
      return keepMounted;
    },
  });

  const shouldRender = $derived(store.mounted || keepMounted);
  const portalOwnerRole = $derived(store.nested || menubar ? 'group' : undefined);
</script>

{#if shouldRender}
  <FloatingPortal
    {container}
    {portalOwnerRole}
    class={classProp}
    style={styleProp}
    {render}
    bind:ref
    {...restProps}
  >
    {@render children?.()}
  </FloatingPortal>
{/if}
