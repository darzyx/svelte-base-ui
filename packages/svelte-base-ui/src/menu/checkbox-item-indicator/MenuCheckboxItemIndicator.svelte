<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createUnmountAfterClose } from '../../internals/createUnmountAfterClose.svelte.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { popupTransitionStateMapping } from '../../utils/popupStateMapping.js';
  import { useMenuCheckboxItemContext } from '../MenuContext.svelte.js';
  import type {
    MenuCheckboxItemIndicatorProps,
    MenuCheckboxItemIndicatorState,
  } from '../types.js';

  const indicatorMapping: StateAttributesMapping<MenuCheckboxItemIndicatorState> = {
    ...popupTransitionStateMapping,
    checked(value) {
      return value ? { 'data-checked': '' } : { 'data-unchecked': '' };
    },
  };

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
  let indicatorElement = $state.raw<HTMLElement | null>(null);

  const lifecycle = createUnmountAfterClose({
    open: () => ctx.checked,
    getElement: () => indicatorElement,
    preventUnmountOnClose: () => false,
    setPreventUnmountOnClose: () => {},
    onUnmount: () => {},
  });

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

  const shouldRender = $derived(keepMounted || lifecycle.mounted);

  const componentState = $derived<MenuCheckboxItemIndicatorState>({
    checked: ctx.checked,
    disabled: ctx.disabled,
    highlighted: ctx.highlighted,
    transitionStatus: lifecycle.transitionStatus,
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
    stateAttributesMapping={indicatorMapping}
    class={classProp}
    style={styleProp}
    bind:ref
    attachment={indicatorAttachment}
    props={renderProps}
  >
    {@render children?.()}
  </Render>
{/if}
