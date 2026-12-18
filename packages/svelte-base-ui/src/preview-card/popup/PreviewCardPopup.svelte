<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createOpenChangeComplete } from '../../internals/createOpenChangeComplete.svelte.js';
  import { createHoverFloatingInteraction } from '../../floating/index.js';
  import { popupTransitionStateMapping } from '../../utils/popupStateMapping.js';
  import { getDisabledMountTransitionStyles } from '../../utils/popups/popupHelpers.js';
  import {
    usePreviewCardPositionerContext,
    usePreviewCardRootContext,
  } from '../root/PreviewCardContext.svelte.js';
  import type { PreviewCardPopupProps, PreviewCardPopupState } from '../types.js';

  let {
    id: idProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: PreviewCardPopupProps = $props();

  const store = usePreviewCardRootContext();
  const positioner = usePreviewCardPositionerContext();

  let popupElement = $state.raw<HTMLElement | null>(null);

  createOpenChangeComplete({
    enabled: () => store.open,
    open: () => store.open,
    getElement: () => popupElement,
    onComplete() {
      if (store.open) {
        store.context.onOpenChangeComplete?.(true);
      }
    },
  });

  createHoverFloatingInteraction(store.floatingRootContext, {
    enabled: () => true,
    closeDelay: () => store.closeDelay,
  });

  const popupAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      popupElement = node;
      store.setPopupElement(node);
    });
    return () => {
      untrack(() => {
        if (popupElement === node) {
          popupElement = null;
          store.setPopupElement(null);
        }
      });
    };
  };

  const resolvedId = $derived(idProp ?? store.defaultFloatingId);

  $effect.pre(() => {
    const customId = typeof idProp === 'string' ? idProp : undefined;
    store.setPopupId(customId);
    return () => {
      store.setPopupId(undefined);
    };
  });

  const componentState = $derived<PreviewCardPopupState>({
    open: store.open,
    side: positioner.side,
    align: positioner.align,
    transitionStatus: store.transitionStatus,
  });

  const renderProps = $derived([
    store.floatingInteractionProps,
    {
      id: resolvedId,
    },
    getDisabledMountTransitionStyles(store.transitionStatus),
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={popupTransitionStateMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={popupAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
