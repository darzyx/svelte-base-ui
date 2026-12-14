<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { useMenuFilterContext } from '../MenuContext.svelte.js';
  import type { MenuEmptyProps } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: MenuEmptyProps = $props();

  const filterCtx = useMenuFilterContext();
  const isEmpty = $derived(filterCtx.matchCount === 0);

  const componentState: Record<string, never> = {};
  const renderProps = $derived([restProps]);
</script>

{#if isEmpty}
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
{/if}
