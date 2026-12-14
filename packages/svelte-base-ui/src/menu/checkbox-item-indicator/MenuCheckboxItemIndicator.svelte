<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { popupTransitionStateMapping } from '../../utils/popupStateMapping.js';
  import { useMenuCheckboxItemContext } from '../MenuContext.svelte.js';
  import type {
    MenuCheckboxItemIndicatorProps,
    MenuCheckboxItemIndicatorState,
  } from '../types.js';

  let {
    keepMounted = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: MenuCheckboxItemIndicatorProps = $props();

  const ctx = useMenuCheckboxItemContext();

  const shouldRender = $derived(keepMounted || ctx.checked);

  const componentState = $derived<MenuCheckboxItemIndicatorState>({
    checked: ctx.checked,
    disabled: ctx.disabled,
    highlighted: ctx.highlighted,
    transitionStatus: ctx.transitionStatus,
  });

  const renderProps = $derived([
    {
      'aria-hidden': 'true' as const,
    },
    restProps,
  ]);
</script>

{#if shouldRender}
  <Render
    defaultTagName="span"
    {render}
    state={componentState}
    stateAttributesMapping={popupTransitionStateMapping}
    class={classProp}
    style={styleProp}
    bind:ref
    props={renderProps}
  >
    {@render children?.()}
  </Render>
{/if}
