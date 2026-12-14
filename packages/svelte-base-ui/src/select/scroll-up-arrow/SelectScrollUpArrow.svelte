<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import {
    useSelectPositionerContext,
    useSelectRootContext,
  } from '../SelectContext.svelte.js';
  import type { SelectScrollArrowProps, SelectScrollArrowState } from '../types.js';

  let {
    keepMounted = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: SelectScrollArrowProps = $props();

  const store = useSelectRootContext();
  const positioner = useSelectPositionerContext();

  const visible = $derived(store.scrollUpArrowVisible);
  const shouldRender = $derived(keepMounted || visible);

  function scrollStep(): void {
    const target = store.listElement ?? store.popupElement;
    if (target) {
      target.scrollTop = Math.max(0, target.scrollTop - 40);
      store.updateScrollArrows(target);
    }
  }

  const componentState = $derived<SelectScrollArrowState>({
    direction: 'up',
    visible,
    side: positioner.side,
  });

  const renderProps = $derived([
    {
      'aria-hidden': 'true' as const,
      onclick: scrollStep,
    },
    restProps,
  ]);
</script>

{#if shouldRender}
  <Render
    defaultTagName="div"
    {render}
    state={componentState}
    class={classProp}
    style={styleProp}
    bind:ref
    props={renderProps}
  >
    {#if children}
      {@render children()}
    {:else}
      ▲
    {/if}
  </Render>
{/if}
