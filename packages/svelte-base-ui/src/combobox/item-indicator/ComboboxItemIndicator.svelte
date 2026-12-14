<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { popupTransitionStateMapping } from '../../utils/popupStateMapping.js';
  import { useComboboxItemContext } from '../ComboboxContext.svelte.js';
  import type { ComboboxItemIndicatorProps, ComboboxItemIndicatorState } from '../types.js';

  let {
    keepMounted = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ComboboxItemIndicatorProps = $props();

  const item = useComboboxItemContext();
  const shouldRender = $derived(keepMounted || item.selected);

  const componentState = $derived<ComboboxItemIndicatorState>({
    selected: item.selected,
    highlighted: item.highlighted,
    disabled: item.disabled,
    transitionStatus: item.transitionStatus,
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
