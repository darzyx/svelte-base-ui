<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { popupTransitionStateMapping } from '../../utils/popupStateMapping.js';
  import { useMenuRadioItemContext } from '../MenuContext.svelte.js';
  import type {
    MenuRadioItemIndicatorProps,
    MenuRadioItemIndicatorState,
  } from '../types.js';

  let {
    keepMounted = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: MenuRadioItemIndicatorProps = $props();

  const ctx = useMenuRadioItemContext();

  const shouldRender = $derived(keepMounted || ctx.checked);

  const componentState = $derived<MenuRadioItemIndicatorState>({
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
