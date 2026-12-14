<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { platform as floatingPlatform } from '@floating-ui/dom';
  import { rectToClientRect, type ClientRectObject } from '@floating-ui/utils';
  import { Render } from '../../use-render/index.js';
  import { createOpenChangeComplete } from '../../internals/createOpenChangeComplete.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { COMPOSITE_KEYS } from '../../internals/composite/composite.js';
  import {
    FloatingFocusManager,
    contains,
    createAttribute,
    isStationaryWebKitPointer,
  } from '../../floating/index.js';
  import { useDirection } from '../../direction-provider/index.js';
  import { useToolbarRootContext } from '../../toolbar/root/ToolbarRootContext.svelte.js';
  import { addEventListener } from '../../utils/addEventListener.js';
  import { AnimationFrame } from '../../utils/animationFrame.svelte.js';
  import { clamp } from '../../utils/clamp.js';
  import { ownerDocument, ownerWindow } from '../../utils/owner.js';
  import { platform } from '../../utils/platform/index.js';
  import { popupTransitionStateMapping } from '../../utils/popupStateMapping.js';
  import {
    FOCUSABLE_POPUP_PROPS,
    getDisabledMountTransitionStyles,
  } from '../../utils/popups/popupHelpers.js';
  import {
    clearStyles,
    getMaxScrollOffset,
    LIST_FUNCTIONAL_STYLES,
    SCROLL_EDGE_TOLERANCE_PX,
  } from '../utils.js';
  import {
    useSelectPositionerContext,
    useSelectRootContext,
  } from '../SelectContext.svelte.js';
  import type { SelectPopupProps, SelectPopupState } from '../types.js';

  const TRANSFORM_STYLE_RESETS = [
    ['transform', 'none'],
    ['scale', '1'],
    ['translate', '0 0'],
  ] as const;

  type TransformStyleProperty = (typeof TRANSFORM_STYLE_RESETS)[number][0];

  function getMaxPopupHeight(popupStyles: CSSStyleDeclaration): number {
    const maxHeightStyle = popupStyles.maxHeight;
    return maxHeightStyle.endsWith('px') ? parseFloat(maxHeightStyle) || Infinity : Infinity;
  }

  function getMaxScrollTop(scroller: HTMLElement): number {
    return getMaxScrollOffset(scroller.scrollHeight, scroller.clientHeight);
  }

  function getScale(element: HTMLElement): { x: number; y: number } {
    return floatingPlatform.getScale(element) as { x: number; y: number };
  }

  function normalizeSize(size: number, axis: 'x' | 'y', scale: { x: number; y: number }): number {
    return size / scale[axis];
  }

  function normalizeRect(
    rect: DOMRect | DOMRectReadOnly,
    scale: { x: number; y: number },
  ): ClientRectObject {
    return rectToClientRect({
      x: normalizeSize(rect.x, 'x', scale),
      y: normalizeSize(rect.y, 'y', scale),
      width: normalizeSize(rect.width, 'x', scale),
      height: normalizeSize(rect.height, 'y', scale),
    });
  }

  function unsetTransformStyles(el: HTMLElement): () => void {
    const { style } = el;
    const originalStyles = {} as Record<TransformStyleProperty, string>;

    for (const [property, value] of TRANSFORM_STYLE_RESETS) {
      originalStyles[property] = style.getPropertyValue(property);
      style.setProperty(property, value, 'important');
    }

    return () => {
      for (const [property] of TRANSFORM_STYLE_RESETS) {
        const originalValue = originalStyles[property];
        if (originalValue) {
          style.setProperty(property, originalValue);
        } else {
          style.removeProperty(property);
        }
      }
    };
  }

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
  const insideToolbar = useToolbarRootContext(true) != null;

  let popupElement = $state.raw<HTMLElement | null>(null);
  let originalPositionerStyles: Record<string, string> | null = null;
  let initialPlaced = false;
  let reachedMaxHeight = false;

  const scrollArrowFrame = AnimationFrame.create();

  $effect(() => () => scrollArrowFrame.cancel());

  function handleScroll(scroller: HTMLElement): void {
    const posEl = store.positionerElement;
    if (!posEl || !popupElement || !initialPlaced) {
      return;
    }

    const isTopPositioned = posEl.style.top === '0px';
    const isBottomPositioned = posEl.style.bottom === '0px';

    if (
      reachedMaxHeight ||
      !positioner.alignItemWithTriggerActive ||
      (!isTopPositioned && !isBottomPositioned)
    ) {
      store.handleScrollArrowVisibility(scroller);
      return;
    }

    const scale = getScale(posEl);
    const currentHeight = normalizeSize(posEl.getBoundingClientRect().height, 'y', scale);
    const doc = ownerDocument(posEl);
    const win = ownerWindow(posEl);
    const positionerStyles = win.getComputedStyle(posEl);
    const marginTop = parseFloat(positionerStyles.marginTop);
    const marginBottom = parseFloat(positionerStyles.marginBottom);
    const maxPopupHeight = getMaxPopupHeight(win.getComputedStyle(popupElement));
    const maxAvailableHeight = Math.min(
      doc.documentElement.clientHeight - marginTop - marginBottom,
      maxPopupHeight,
    );

    const scrollTop = scroller.scrollTop;
    const maxScrollTop = getMaxScrollTop(scroller);

    let nextScrollTop: number | null = null;

    const setHeight = (height: number) => {
      posEl.style.height = `${height}px`;
    };

    const diff = isTopPositioned ? maxScrollTop - scrollTop : scrollTop;
    const nextHeight = Math.min(currentHeight + diff, maxAvailableHeight);

    if (diff <= SCROLL_EDGE_TOLERANCE_PX) {
      const heightDelta = clamp(diff, 0, maxAvailableHeight - currentHeight);
      if (heightDelta > 0) {
        setHeight(currentHeight + heightDelta);
      }
      scroller.scrollTop = isTopPositioned ? maxScrollTop : 0;
      if (maxAvailableHeight - (currentHeight + heightDelta) <= SCROLL_EDGE_TOLERANCE_PX) {
        reachedMaxHeight = true;
      }
      store.handleScrollArrowVisibility(scroller);
      return;
    }

    if (maxAvailableHeight - nextHeight > SCROLL_EDGE_TOLERANCE_PX) {
      nextScrollTop = isTopPositioned ? Infinity : 0;
    } else if (isBottomPositioned && scrollTop < maxScrollTop) {
      const overshoot = currentHeight + diff - maxAvailableHeight;
      nextScrollTop = scrollTop - (diff - overshoot);
    }

    const nextPositionerHeight = Math.ceil(nextHeight);

    if (nextPositionerHeight > 0) {
      setHeight(nextPositionerHeight);
    }

    if (nextScrollTop != null) {
      const target = clamp(nextScrollTop, 0, getMaxScrollTop(scroller));

      if (Math.abs(scroller.scrollTop - target) > SCROLL_EDGE_TOLERANCE_PX) {
        scroller.scrollTop = target;
      }
    }

    if (nextPositionerHeight >= maxAvailableHeight - SCROLL_EDGE_TOLERANCE_PX) {
      reachedMaxHeight = true;
    }

    store.handleScrollArrowVisibility(scroller);
  }

  $effect.pre(() => {
    store.scrollHandler = handleScroll;
    return () => {
      if (store.scrollHandler === handleScroll) {
        store.scrollHandler = null;
      }
    };
  });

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
    if (store.open || positioner.alignItemWithTriggerActive) {
      return;
    }
    initialPlaced = false;
    reachedMaxHeight = false;
    if (originalPositionerStyles) {
      clearStyles(store.positionerElement, originalPositionerStyles);
    }
  });

  // Upstream SelectPopup.tsx:227-419 — align selected item text with trigger value text
  $effect.pre(() => {
    const posEl = store.positionerElement;
    const triggerEl = store.triggerElement;
    const popupEl = popupElement;
    const listEl = store.listElement;
    const isAlignActive = positioner.alignItemWithTriggerActive;
    const isPositioned = positioner.isPositioned;
    const dir = direction.current;
    // Re-run alignment if items mount/update while opening
    void store.itemsVersion;

    if (
      !store.open ||
      !triggerEl ||
      !posEl ||
      !popupEl ||
      (isAlignActive && !isPositioned)
    ) {
      return;
    }

    initialPlaced = true;
    popupEl.style.removeProperty('--transform-origin');

    if (!isAlignActive) {
      scrollArrowFrame.request(() => {
        store.handleScrollArrowVisibility(listEl || popupEl);
      });
      return;
    }

    const doc = ownerDocument(triggerEl);
    const win = ownerWindow(posEl);
    const rawTriggerRect = triggerEl.getBoundingClientRect();
    const viewportWidth = doc.documentElement.clientWidth;
    const rawViewportHeight = doc.documentElement.clientHeight;
    // Skip geometric alignment in zero-layout JSDOM environments while keeping data-side="none"
    if (rawViewportHeight === 0 && rawTriggerRect.height === 0 && rawTriggerRect.width === 0) {
      return;
    }

    if (originalPositionerStyles) {
      clearStyles(posEl, originalPositionerStyles);
      popupEl.style.height = '';
    }

    const restoreTransforms = unsetTransformStyles(popupEl);

    try {
      const textEl = store.getAlignmentTextElement();
      const valueEl = store.valueElement;

      const posStyles = win.getComputedStyle(posEl);
      const popStyles = win.getComputedStyle(popupEl);

      const scale = getScale(triggerEl);
      const triggerRect = normalizeRect(rawTriggerRect, scale);
      const positionerRect = normalizeRect(posEl.getBoundingClientRect(), scale);
      const triggerHeight = triggerRect.height;
      const scroller = listEl || popupEl;
      const scrollHeight = scroller.scrollHeight;

      const borderBottom = parseFloat(popStyles.borderBottomWidth) || 0;
      const marginTop = parseFloat(posStyles.marginTop) || 10;
      const marginBottom = parseFloat(posStyles.marginBottom) || 10;
      const minHeight = parseFloat(posStyles.minHeight) || 100;
      const maxPopupHeight = getMaxPopupHeight(popStyles);

      const paddingLeft = 5;
      const paddingRight = 5;
      const triggerCollisionThreshold = 20;

      const viewportHeight = rawViewportHeight - marginTop - marginBottom;
      const availableSpaceBeneathTrigger = viewportHeight - triggerRect.bottom + triggerHeight;

      let textRect: ClientRectObject | undefined;
      let alignedLeft =
        dir === 'rtl' ? triggerRect.right - positionerRect.width : triggerRect.left;
      let offsetY = 0;

      if (textEl && valueEl) {
        const valueRect = normalizeRect(valueEl.getBoundingClientRect(), scale);
        textRect = normalizeRect(textEl.getBoundingClientRect(), scale);

        alignedLeft =
          positionerRect.left +
          (dir === 'rtl' ? valueRect.right - textRect.right : valueRect.left - textRect.left);
        const valueCenterFromTriggerTop = valueRect.top - triggerRect.top + valueRect.height / 2;
        const textCenterFromPositionerTop = textRect.top - positionerRect.top + textRect.height / 2;
        offsetY = textCenterFromPositionerTop - valueCenterFromTriggerTop;
      }

      const idealHeight = availableSpaceBeneathTrigger + offsetY + marginBottom + borderBottom;
      let height = Math.min(viewportHeight, idealHeight);
      const maxHeight = viewportHeight - marginTop - marginBottom;
      const scrollTop = idealHeight - height;
      const maxRight = viewportWidth - paddingRight;

      posEl.style.left = `${clamp(
        alignedLeft,
        paddingLeft,
        Math.max(paddingLeft, maxRight - positionerRect.width),
      )}px`;
      posEl.style.height = `${height}px`;
      posEl.style.maxHeight = 'none';
      posEl.style.marginTop = `${marginTop}px`;
      posEl.style.marginBottom = `${marginBottom}px`;
      popupEl.style.height = '100%';

      const maxScrollTop = getMaxScrollTop(scroller);
      const isTopPositioned = scrollTop >= maxScrollTop - SCROLL_EDGE_TOLERANCE_PX;

      if (isTopPositioned) {
        height = Math.min(viewportHeight, positionerRect.height) - (scrollTop - maxScrollTop);
      }

      const fallbackToAlignPopupToTrigger =
        triggerRect.top < triggerCollisionThreshold ||
        triggerRect.bottom > viewportHeight - triggerCollisionThreshold ||
        Math.ceil(height) + SCROLL_EDGE_TOLERANCE_PX < Math.min(scrollHeight, minHeight);

      const isPinchZoomed = (win.visualViewport?.scale ?? 1) !== 1 && platform.engine.webkit;

      if (fallbackToAlignPopupToTrigger || isPinchZoomed) {
        if (originalPositionerStyles) {
          clearStyles(posEl, originalPositionerStyles);
        }
        popupEl.style.height = '';
        positioner.setControlledAlignItemWithTrigger(false);
        return;
      }

      const initialHeight = Math.max(minHeight, height);

      if (isTopPositioned) {
        const topOffset = Math.max(0, viewportHeight - idealHeight);
        posEl.style.top = positionerRect.height >= maxHeight ? '0' : `${topOffset}px`;
        posEl.style.bottom = '';
        posEl.style.height = `${height}px`;
        scroller.scrollTop = getMaxScrollTop(scroller);
      } else {
        posEl.style.top = '';
        posEl.style.bottom = '0';
        scroller.scrollTop = scrollTop;
      }

      if (textRect) {
        const popupTop = positionerRect.top;
        const popupHeight = positionerRect.height;
        const textCenterY = textRect.top + textRect.height / 2;

        const clampedY = clamp(
          popupHeight > 0 ? ((textCenterY - popupTop) / popupHeight) * 100 : 50,
          0,
          100,
        );
        popupEl.style.setProperty('--transform-origin', `50% ${clampedY}%`);
      }

      if (initialHeight === viewportHeight || height >= maxPopupHeight) {
        reachedMaxHeight = true;
      }

      store.handleScrollArrowVisibility(scroller);

      if (
        store.highlightItemOnHover &&
        store.getSelectedIndex() === null &&
        store.getActiveIndex() === null
      ) {
        const first = store.getConnectedItems()[0];
        if (first && !first.isDisabled()) {
          store.setHighlightedElement(first.element, false, false);
        }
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

  function onkeydown(event: KeyboardEvent): void {
    if (insideToolbar && COMPOSITE_KEYS.has(event.key)) {
      event.stopPropagation();
    }
    if (store.disabled) return;
    if (event.key === 'Tab' && event.shiftKey && store.open) {
      const target = event.target as Element | null;
      if (target && popupElement && !popupElement.contains(target)) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      const details = createChangeEventDetails(REASONS.focusOut, event);
      store.setOpen(false, details);
      if (!details.isCanceled && store.triggerElement) {
        store.triggerElement.focus();
      }
      return;
    }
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

  function onscroll(event: Event): void {
    if (store.listElement) {
      return;
    }
    handleScroll(event.currentTarget as HTMLElement);
  }

  function onblur(event: FocusEvent): void {
    const relatedTarget = event.relatedTarget as Element | null;
    if (
      store.open &&
      relatedTarget != null &&
      !relatedTarget.hasAttribute(createAttribute('focus-guard')) &&
      !contains(store.positionerElement, relatedTarget) &&
      !contains(store.triggerElement, relatedTarget)
    ) {
      store.setOpen(false, createChangeEventDetails(REASONS.focusOut, event));
    }
  }

  function onpointermove(event: PointerEvent): void {
    if (isStationaryWebKitPointer(event)) {
      return;
    }
    if (event.pointerType !== 'touch') {
      store.pointerModality = true;
    }
  }

  function onpointerleave(event: PointerEvent): void {
    if (
      !store.open ||
      !store.highlightItemOnHover ||
      !store.pointerModality ||
      event.pointerType === 'touch'
    ) {
      return;
    }
    if (store.highlightedElement) {
      const wasFocusedOnItem =
        popupElement &&
        document.activeElement &&
        document.activeElement !== popupElement &&
        popupElement.contains(document.activeElement);
      store.setHighlightedElement(null, false);
      if (wasFocusedOnItem) {
        popupElement?.focus({ preventScroll: true });
      }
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
    {
      ...(store.hasListPart
        ? {
            role: 'presentation',
          }
        : {
            id: store.floatingId,
            role: 'listbox',
            'aria-multiselectable': store.multiple ? 'true' : undefined,
            'aria-readonly': store.readOnly ? 'true' : undefined,
          }),
      ...FOCUSABLE_POPUP_PROPS,
      ...(positioner.alignItemWithTriggerActive
        ? { style: store.hasListPart ? { height: '100%' } : LIST_FUNCTIONAL_STYLES }
        : undefined),
      onkeydown,
      onscroll,
      onblur,
      onpointermove,
      onpointerleave,
    },
    getDisabledMountTransitionStyles(store.transitionStatus),
    restProps,
  ]);
</script>

<FloatingFocusManager
  context={store.floatingRootContext}
  openInteractionType={store.openMethod}
  modal={false}
  disabled={!store.mounted}
  initialFocus={() => {
    if (popupElement && popupElement.contains(ownerDocument(popupElement).activeElement)) {
      return false;
    }
    return store.highlightedElement ?? popupElement;
  }}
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
