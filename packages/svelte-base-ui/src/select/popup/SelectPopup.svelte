<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createOpenChangeComplete } from '../../internals/createOpenChangeComplete.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { createTypeahead, FloatingFocusManager } from '../../floating/index.js';
  import { useDirection } from '../../direction-provider/index.js';
  import { addEventListener } from '../../utils/addEventListener.js';
  import { clamp } from '../../utils/clamp.js';
  import { ownerDocument, ownerWindow } from '../../utils/owner.js';
  import { platform } from '../../utils/platform/index.js';
  import { popupTransitionStateMapping } from '../../utils/popupStateMapping.js';
  import {
    FOCUSABLE_POPUP_PROPS,
    getDisabledMountTransitionStyles,
  } from '../../utils/popups/popupHelpers.js';
  import {
    useSelectPositionerContext,
    useSelectRootContext,
  } from '../SelectContext.svelte.js';
  import type { SelectPopupProps, SelectPopupState } from '../types.js';

  let {
    finalFocus = true,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: SelectPopupProps = $props();

  const store = useSelectRootContext();
  const positioner = useSelectPositionerContext();
  const direction = useDirection();

  let popupElement = $state.raw<HTMLElement | null>(null);
  let originalPositionerStyles: Record<string, string> | null = null;
  let initialPlaced = false;

  function unsetTransformStyles(el: HTMLElement): () => void {
    const prevTransform = el.style.transform;
    const prevScale = el.style.scale;
    const prevTranslate = el.style.translate;
    const prevTransition = el.style.transition;
    el.style.transition = 'none';
    el.style.transform = 'none';
    el.style.scale = 'none';
    el.style.translate = 'none';
    return () => {
      el.style.transform = prevTransform;
      el.style.scale = prevScale;
      el.style.translate = prevTranslate;
      el.style.transition = prevTransition;
    };
  }

  function restorePositionerStyles(el: HTMLElement | null): void {
    if (!el || !originalPositionerStyles) return;
    for (const [key, val] of Object.entries(originalPositionerStyles)) {
      (el.style as any)[key] = val;
    }
  }

  $effect.pre(() => {
    const posEl = store.positionerElement;
    if (!posEl || !popupElement || originalPositionerStyles) return;
    originalPositionerStyles = {
      top: posEl.style.top || '0',
      left: posEl.style.left || '0',
      right: posEl.style.right,
      height: posEl.style.height,
      bottom: posEl.style.bottom,
      minHeight: posEl.style.minHeight,
      maxHeight: posEl.style.maxHeight,
      marginTop: posEl.style.marginTop,
      marginBottom: posEl.style.marginBottom,
    };
  });

  $effect.pre(() => {
    if (store.open && positioner.alignItemWithTriggerActive) {
      return;
    }
    initialPlaced = false;
    restorePositionerStyles(store.positionerElement);
  });

  // Upstream SelectPopup.tsx:227-419 — align selected item text with trigger value text
  $effect.pre(() => {
    const posEl = store.positionerElement;
    const triggerEl = store.triggerElement;
    const popupEl = popupElement;
    if (
      !store.open ||
      !triggerEl ||
      !posEl ||
      !popupEl ||
      !positioner.alignItemWithTriggerActive ||
      !positioner.isPositioned ||
      initialPlaced ||
      untrack(() => store.transitionStatus) === 'ending'
    ) {
      return;
    }

    const doc = ownerDocument(triggerEl);
    const win = ownerWindow(posEl);
    const triggerRect = triggerEl.getBoundingClientRect();
    const viewportWidth = doc.documentElement.clientWidth;
    const rawViewportHeight = doc.documentElement.clientHeight;
    // Skip geometric alignment in zero-layout JSDOM environments while keeping data-side="none"
    if (rawViewportHeight === 0 && triggerRect.height === 0 && triggerRect.width === 0) {
      return;
    }

    initialPlaced = true;
    const restoreTransforms = unsetTransformStyles(popupEl);

    try {
      const posStyles = win.getComputedStyle(posEl);
      const popStyles = win.getComputedStyle(popupEl);
      const marginTop = parseFloat(posStyles.marginTop) || 10;
      const marginBottom = parseFloat(posStyles.marginBottom) || 10;
      const minHeight = parseFloat(posStyles.minHeight) || 100;
      const borderBottom = parseFloat(popStyles.borderBottomWidth) || 0;
      const paddingLeft = 5;
      const paddingRight = 5;
      const triggerCollisionThreshold = 20;

      const viewportHeight = rawViewportHeight - marginTop - marginBottom;
      const positionerRect = posEl.getBoundingClientRect();
      const scroller = store.listElement ?? popupEl;
      const scrollHeight = scroller.scrollHeight;
      const textEl = store.getAlignmentTextElement();
      const valueEl = store.valueElement ?? triggerEl;

      let alignedLeft =
        direction.current === 'rtl' ? triggerRect.right - positionerRect.width : triggerRect.left;
      let offsetY = 0;
      let textRect: DOMRect | undefined;

      if (textEl && valueEl) {
        const valueRect = valueEl.getBoundingClientRect();
        textRect = textEl.getBoundingClientRect();
        alignedLeft =
          positionerRect.left +
          (direction.current === 'rtl'
            ? valueRect.right - textRect.right
            : valueRect.left - textRect.left);
        const valueCenterFromTriggerTop = valueRect.top - triggerRect.top + valueRect.height / 2;
        const textCenterFromPositionerTop = textRect.top - positionerRect.top + textRect.height / 2;
        offsetY = textCenterFromPositionerTop - valueCenterFromTriggerTop;
      }

      const availableSpaceBeneathTrigger = viewportHeight - triggerRect.bottom + triggerRect.height;
      const idealHeight = availableSpaceBeneathTrigger + offsetY + marginBottom + borderBottom;
      let height = Math.min(viewportHeight, idealHeight);
      const maxHeight = viewportHeight - marginTop - marginBottom;
      const scrollTop = idealHeight - height;
      const maxRight = viewportWidth - paddingRight;

      posEl.style.left = `${clamp(alignedLeft, paddingLeft, Math.max(paddingLeft, maxRight - positionerRect.width))}px`;
      posEl.style.height = `${height}px`;
      posEl.style.maxHeight = 'none';
      posEl.style.marginTop = `${marginTop}px`;
      posEl.style.marginBottom = `${marginBottom}px`;
      popupEl.style.height = '100%';

      const maxScrollTop = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
      const isTopPositioned = scrollTop >= maxScrollTop - 1;
      if (isTopPositioned) {
        height = Math.min(viewportHeight, positionerRect.height) - (scrollTop - maxScrollTop);
      }

      const fallbackToAlignPopupToTrigger =
        triggerRect.top < triggerCollisionThreshold ||
        triggerRect.bottom > viewportHeight - triggerCollisionThreshold ||
        Math.ceil(height) + 1 < Math.min(scrollHeight, minHeight);

      const isPinchZoomed = (win.visualViewport?.scale ?? 1) !== 1 && platform.engine.webkit;

      if (fallbackToAlignPopupToTrigger || isPinchZoomed) {
        restorePositionerStyles(posEl);
        popupEl.style.height = '';
        positioner.setControlledAlignItemWithTrigger(false);
        return;
      }

      if (isTopPositioned) {
        const topOffset = Math.max(0, viewportHeight - idealHeight);
        posEl.style.top = positionerRect.height >= maxHeight ? '0' : `${topOffset}px`;
        posEl.style.bottom = '';
        posEl.style.height = `${height}px`;
        scroller.scrollTop = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
      } else {
        posEl.style.top = '';
        posEl.style.bottom = '0';
        scroller.scrollTop = scrollTop;
      }

      if (textRect && positionerRect.height > 0) {
        const textCenterY = textRect.top + textRect.height / 2;
        const clampedY = clamp(
          ((textCenterY - positionerRect.top) / positionerRect.height) * 100,
          0,
          100,
        );
        popupEl.style.setProperty('--transform-origin', `50% ${clampedY}%`);
      }
    } finally {
      restoreTransforms();
    }
  });

  // Close aligned select on window resize (matching upstream SelectPopup.tsx:421-433)
  $effect(() => {
    const posEl = store.positionerElement;
    if (!positioner.alignItemWithTriggerActive || !posEl || !store.open) {
      return undefined;
    }
    const win = ownerWindow(posEl);
    return addEventListener(win, 'resize', (event) => {
      store.setOpen(false, createChangeEventDetails(REASONS.windowResize, event));
    });
  });

  createOpenChangeComplete({
    enabled: () => store.open,
    open: () => store.open,
    getElement: () => popupElement,
    onComplete() {
      if (store.open) {
        store.onOpenChangeComplete?.(true);
      }
    },
  });

  // Highlight selected or first option when opened
  $effect(() => {
    if (store.open && popupElement) {
      queueMicrotask(() => {
        if (store.open && !store.highlightedElement) {
          store.highlightSelectedOrFirst(true);
        }
      });
    }
  });

  const typeahead = createTypeahead(store.floatingRootContext, {
    enabled: () => store.open && !store.disabled,
    listRef: () => store.getItemLabels(),
    activeIndex: () => store.getActiveIndex(),
    onTypingChange(typing) {
      store.setIsTyping(typing);
    },
    onMatch(index) {
      store.highlightIndex(index, true);
    },
  });

  function onkeydown(event: KeyboardEvent): void {
    if (store.disabled) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      store.moveHighlight(1, true);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      store.moveHighlight(-1, true);
    } else if (event.key === 'Home') {
      event.preventDefault();
      store.moveHighlight('first', true);
    } else if (event.key === 'End') {
      event.preventDefault();
      store.moveHighlight('last', true);
    } else if (
      (event.key === 'Enter' || (event.key === ' ' && !store.isTyping)) &&
      event.target === popupElement &&
      store.highlightedElement
    ) {
      event.preventDefault();
      store.highlightedElement.click();
    }
  }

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

  $effect.pre(() => {
    const customId = typeof restProps.id === 'string' ? restProps.id : undefined;
    store.setPopupId(customId);
    return () => {
      store.setPopupId(undefined);
    };
  });

  const componentState = $derived<SelectPopupState>({
    open: store.open,
    side: positioner.side,
    align: positioner.align,
    transitionStatus: store.transitionStatus,
  });

  const renderProps = $derived([
    store.floatingInteractionProps,
    typeahead().floating,
    {
      id: store.hasListPart ? undefined : store.floatingId,
      role: store.hasListPart ? undefined : 'listbox',
      'aria-multiselectable': !store.hasListPart && store.multiple ? 'true' : undefined,
      ...FOCUSABLE_POPUP_PROPS,
      onkeydown,
    },
    getDisabledMountTransitionStyles(store.transitionStatus),
    restProps,
  ]);
</script>

<FloatingFocusManager
  context={store.floatingRootContext}
  openInteractionType={store.openMethod}
  modal={store.modal}
  disabled={!store.mounted}
  initialFocus={() => store.highlightedElement ?? popupElement}
  returnFocus={finalFocus}
  restoreFocus="popup"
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
