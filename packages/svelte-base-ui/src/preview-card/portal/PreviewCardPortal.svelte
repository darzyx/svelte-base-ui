<script lang="ts">
  import FloatingPortal from '../../floating/FloatingPortal.svelte';
  import { setPopupPortalContext } from '../../utils/popups/popupPortalContext.svelte.js';
  import { usePreviewCardRootContext } from '../root/PreviewCardContext.svelte.js';
  import type { PreviewCardPortalProps } from '../types.js';

  let {
    container,
    keepMounted = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: PreviewCardPortalProps = $props();

  const store = usePreviewCardRootContext();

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
    {@render children?.()}
  </FloatingPortal>
{/if}
