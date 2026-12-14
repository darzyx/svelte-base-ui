<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createUnmountAfterClose } from '../../internals/createUnmountAfterClose.svelte.js';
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
  let indicatorElement = $state.raw<HTMLElement | null>(null);

  const unmountLifecycle = createUnmountAfterClose({
    open: () => item.selected,
    getElement: () => indicatorElement,
    preventUnmountOnClose: () => false,
    setPreventUnmountOnClose: () => {},
    onUnmount: () => {},
  });

  const shouldRender = $derived(keepMounted || unmountLifecycle.mounted);

  const indicatorAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      indicatorElement = node;
    });
    return () => {
      untrack(() => {
        if (indicatorElement === node) {
          indicatorElement = null;
        }
      });
    };
  };

  const componentState = $derived<ComboboxItemIndicatorState>({
    selected: item.selected,
    highlighted: item.highlighted,
    disabled: item.disabled,
    transitionStatus: unmountLifecycle.transitionStatus,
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
    attachment={indicatorAttachment}
    props={renderProps}
  >
    {@render children?.()}
  </Render>
{/if}
