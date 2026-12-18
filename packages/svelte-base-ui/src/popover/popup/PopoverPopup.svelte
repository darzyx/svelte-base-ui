<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { isHTMLElement } from '@floating-ui/utils/dom';
  import { Render } from '../../use-render/index.js';
  import { createOpenChangeComplete } from '../../internals/createOpenChangeComplete.svelte.js';
  import { REASONS } from '../../internals/reasons.js';
  import { COMPOSITE_KEYS } from '../../internals/composite/composite.js';
  import { createHoverFloatingInteraction, FloatingFocusManager } from '../../floating/index.js';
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
    id: idProp,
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
  let beforeContentGuardEl = $state.raw<HTMLSpanElement | null>(null);

  $effect.pre(() => {
    store.context.beforeContentFocusGuardEl = beforeContentGuardEl;
  });

  // Close completion is handled in PopoverRoot via createUnmountAfterClose (avoiding spurious
  // onOpenChangeComplete(false) on initial mount with keepMounted).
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
    enabled: () => store.openOnHover && !store.disabled,
    closeDelay: () => store.closeDelay,
  });

  const resolvedInitialFocus = $derived(
    initialFocus === undefined ? createDefaultInitialFocus(() => popupElement) : initialFocus,
  );

  // Match upstream: focus trap is only active when modal !== false AND a Close part is present.
  const focusManagerModal = $derived(store.modal !== false && store.hasClosePart);

  $effect.pre(() => {
    store.setFocusManagerModal(focusManagerModal);
  });

  const resolvedId = $derived(idProp ?? store.defaultFloatingId);

  const popupAttachment: Attachment<HTMLElement> = (node) => {
    const syncRenderedId = () => {
      if (!render) {
        return;
      }
      const attr = node.getAttribute('id');
      store.setPopupId(attr ?? '');
    };
    untrack(() => {
      popupElement = node;
      store.setPopupElement(node);
      syncRenderedId();
    });
    let observer: MutationObserver | undefined;
    if (render && typeof MutationObserver !== 'undefined') {
      observer = new MutationObserver(syncRenderedId);
      observer.observe(node, { attributes: true, attributeFilter: ['id'] });
    }
    return () => {
      observer?.disconnect();
      untrack(() => {
        if (popupElement === node) {
          popupElement = null;
          store.setPopupElement(null);
        }
      });
    };
  };

  $effect.pre(() => {
    const customId = typeof idProp === 'string' ? idProp : undefined;
    if (!render || customId !== undefined) {
      store.setPopupId(customId);
    }
    return () => {
      store.setPopupId(undefined);
    };
  });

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
      id: resolvedId,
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
  getInsideElements={() => [store.context.beforeTriggerFocusGuardEl]}
  previousFocusableElement={isHTMLElement(store.activeTriggerElement)
    ? store.activeTriggerElement
    : undefined}
  nextFocusableElement={() => store.context.triggerFocusTargetEl}
  bind:beforeContentFocusGuardRef={beforeContentGuardEl}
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
