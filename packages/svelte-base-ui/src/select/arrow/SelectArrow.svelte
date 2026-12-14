<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { popupTransitionStateMapping } from '../../utils/popupStateMapping.js';
  import {
    useSelectPositionerContext,
    useSelectRootContext,
  } from '../SelectContext.svelte.js';
  import type { SelectArrowProps, SelectArrowState } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: SelectArrowProps = $props();

  const store = useSelectRootContext();
  const positioner = useSelectPositionerContext();

  const arrowAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      positioner.setArrowElement(node);
    });
    return () => {
      untrack(() => {
        positioner.setArrowElement(null);
      });
    };
  };

  const componentState = $derived<SelectArrowState>({
    open: store.open,
    side: positioner.side,
    align: positioner.align,
    uncentered: positioner.arrowUncentered,
  });

  const renderProps = $derived([
    {
      'aria-hidden': 'true' as const,
      style: positioner.arrowStyles,
    },
    restProps,
  ]);
</script>

{#if !positioner.alignItemWithTriggerActive}
  <Render
    defaultTagName="div"
    {render}
    state={componentState}
    stateAttributesMapping={popupTransitionStateMapping}
    class={classProp}
    style={styleProp}
    bind:ref
    attachment={arrowAttachment}
    props={renderProps}
  >
    {@render children?.()}
  </Render>
{/if}
