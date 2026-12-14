<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { isHTMLElement } from '@floating-ui/utils/dom';
  import { Render } from '../../use-render/index.js';
  import { createOpenChangeComplete } from '../../internals/createOpenChangeComplete.svelte.js';
  import { REASONS } from '../../internals/reasons.js';
  import { COMPOSITE_KEYS } from '../../internals/composite/composite.js';
  import {
    createHoverFloatingInteraction,
    FloatingFocusManager,
  } from '../../floating/index.js';
  import { useToolbarRootContext } from '../../toolbar/root/ToolbarRootContext.svelte.js';
  import { popupTransitionStateMapping } from '../../utils/popupStateMapping.js';
  import {
    createDefaultInitialFocus,
    FOCUSABLE_POPUP_PROPS,
    getDisabledMountTransitionStyles,
  } from '../../utils/popups/popupHelpers.js';
  import { usePopoverRootContext } from '../root/PopoverRootContext.svelte.js';
  import { usePopoverPositionerContext } from '../positioner/PopoverPositionerContext.svelte.js';
  import type { PopoverPopupProps, PopoverPopupState } from '../types.js';

  let {
    initialFocus,
    finalFocus = true,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: PopoverPopupProps = $props();

  const store = usePopoverRootContext();
  const positioner = usePopoverPositionerContext();
  const insideToolbar = useToolbarRootContext(true) != null;

  let popupElement = $state.raw<HTMLElement | null>(null);

  createOpenChangeComplete({
    open: () => store.open,
    getElement: () => popupElement,
    onComplete() {
      if (!store.open) {
        store.forceUnmount();
      }
      store.context.onOpenChangeComplete?.(store.open);
    },
  });

  createHoverFloatingInteraction(store.floatingRootContext, {
    enabled: () => store.openOnHover && !store.disabled,
    closeDelay: () => store.closeDelay,
  });

  const resolvedInitialFocus = $derived(
    initialFocus === undefined
      ? createDefaultInitialFocus(() => popupElement)
      : initialFocus,
  );

  // Match upstream: modal focus trap applies when modal !== false
  // (when a Close part is present or modal === true / 'trap-focus')
  const focusManagerModal = $derived(store.modal !== false);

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

  const componentState = $derived<PopoverPopupState>({
    open: store.open,
    side: positioner.side,
    align: positioner.align,
    transitionStatus: store.transitionStatus,
    instant: store.instantType,
  });

  const renderProps = $derived([
    store.floatingInteractionProps,
    {
      id: store.floatingId,
      role: 'dialog',
      ...FOCUSABLE_POPUP_PROPS,
      'aria-labelledby': store.titleElementId,
      'aria-describedby': store.descriptionElementId,
      onkeydown(event: KeyboardEvent) {
        if (insideToolbar && COMPOSITE_KEYS.has(event.key)) {
          event.stopPropagation();
        }
      },
    },
    getDisabledMountTransitionStyles(store.transitionStatus),
    restProps,
  ]);
</script>

<FloatingFocusManager
  context={store.floatingRootContext}
  openInteractionType={store.openMethod}
  modal={focusManagerModal}
  disabled={!store.mounted || store.openChangeReason === REASONS.triggerHover}
  initialFocus={resolvedInitialFocus}
  returnFocus={finalFocus}
  restoreFocus="popup"
  previousFocusableElement={isHTMLElement(store.activeTriggerElement)
    ? store.activeTriggerElement
    : undefined}
>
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
</FloatingFocusManager>
