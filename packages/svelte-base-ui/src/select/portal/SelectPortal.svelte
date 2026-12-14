<script lang="ts">
  import { FloatingPortal } from '../../floating/index.js';
  import { setPopupPortalContext } from '../../utils/popups/popupPortalContext.svelte.js';
  import { useSelectRootContext } from '../SelectContext.svelte.js';
  import type { SelectPortalProps } from '../types.js';

  let {
    container,
    keepMounted = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: SelectPortalProps = $props();

  const store = useSelectRootContext();

  setPopupPortalContext({
    get keepMounted() {
      return keepMounted;
    },
  });

  const shouldRender = $derived(store.mounted || store.forceMount || keepMounted);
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
    {@render children?.()}
  </FloatingPortal>
{/if}
