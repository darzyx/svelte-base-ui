<script lang="ts">
  import { FloatingPortal } from '../../floating/index.js';
  import { Render } from '../../use-render/index.js';
  import { setPopupPortalContext } from '../../utils/popups/popupPortalContext.svelte.js';
  import { useSelectRootContext } from '../SelectContext.svelte.js';
  import type { SelectPortalProps } from '../types.js';

  let {
    container,
    keepMounted = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: SelectPortalProps = $props();

  const store = useSelectRootContext();

  setPopupPortalContext({
    get keepMounted() {
      return keepMounted;
    },
  });

  const shouldRender = $derived(store.mounted || keepMounted);
  const componentState: Record<string, never> = {};
  const hasWrapperProps = $derived(
    render !== undefined ||
      classProp !== undefined ||
      styleProp !== undefined ||
      ref !== undefined ||
      Object.keys(restProps).length > 0,
  );
  const renderProps = $derived([restProps]);
</script>

{#if shouldRender}
  <FloatingPortal {container}>
    {#if hasWrapperProps}
      <Render
        defaultTagName="div"
        {render}
        state={componentState}
        class={classProp}
        style={styleProp}
        bind:ref
        props={renderProps}
      >
        {@render children?.()}
      </Render>
    {:else}
      {@render children?.()}
    {/if}
  </FloatingPortal>
{/if}
