<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createOpenChangeComplete } from '../../internals/createOpenChangeComplete.svelte.js';
  import { createAnimationsFinished } from '../../internals/createAnimationsFinished.svelte.js';
  import { REASONS } from '../../internals/reasons.js';
  import { contains, FocusGuard } from '../../floating/index.js';
  import { addEventListener } from '../../utils/addEventListener.js';
  import { AnimationFrame } from '../../utils/animationFrame.svelte.js';
  import { getCssDimensions } from '../../utils/getCssDimensions.js';
  import { ownerWindow } from '../../utils/owner.js';
  import { popupTransitionStateMapping } from '../../utils/popupStateMapping.js';
  import {
    FOCUSABLE_POPUP_PROPS,
    getDisabledMountTransitionStyles,
  } from '../../utils/popups/popupHelpers.js';
  import {
    useNavigationMenuPositionerContext,
    useNavigationMenuRootContext,
  } from '../NavigationMenuContext.svelte.js';
  import type { NavigationMenuPopupProps, NavigationMenuPopupState } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: NavigationMenuPopupProps = $props();

  const root = useNavigationMenuRootContext();
  const positioner = useNavigationMenuPositionerContext();

  let popupElement = $state.raw<HTMLElement | null>(null);

  createOpenChangeComplete({
    enabled: () => root.open,
    open: () => root.open,
    getElement: () => popupElement,
    onComplete() {
      if (root.open) {
        root.onOpenChangeComplete?.(true);
      }
    },
  });

  function onpointerenter(event: PointerEvent): void {
    if (event.pointerType === 'touch') return;
    root.cancelTimers();
  }

  function onpointerleave(event: PointerEvent): void {
    if (event.pointerType === 'touch') return;
    root.scheduleClose(event);
  }

  function onfocusout(event: FocusEvent): void {
    if (!root.open) return;
    const next = event.relatedTarget as Element | null;
    if (!next) return;
    if (
      contains(popupElement, next) ||
      contains(root.positionerElement, next) ||
      contains(root.rootElement, next)
    ) {
      return;
    }
    root.setValue(null, REASONS.focusOut, event);
  }

  let isMeasuring = false;
  let prevSize = { width: 0, height: 0 };
  const sizeFrame = AnimationFrame.create();
  const resizeFrame = AnimationFrame.create();
  let autoResetAbort: AbortController | null = null;
  const runOnceAnimationsFinish = createAnimationsFinished(() => popupElement);

  function cancelAutoReset(): void {
    autoResetAbort?.abort();
    autoResetAbort = null;
  }

  function setSharedFixedSize(node: HTMLElement, width: number, height: number): void {
    node.style.setProperty('--popup-width', `${width}px`);
    node.style.setProperty('--popup-height', `${height}px`);
    root.positionerElement?.style.setProperty('--positioner-width', `${width}px`);
    root.positionerElement?.style.setProperty('--positioner-height', `${height}px`);
  }

  function measureNaturalSize(node: HTMLElement): { width: number; height: number } {
    node.style.setProperty('--popup-width', 'auto');
    node.style.setProperty('--popup-height', 'auto');
    root.positionerElement?.style.setProperty('--positioner-width', 'auto');
    root.positionerElement?.style.setProperty('--positioner-height', 'auto');
    return getCssDimensions(node);
  }

  function setPopupAutoSizes(node: HTMLElement): void {
    node.style.setProperty('--popup-width', 'auto');
    node.style.setProperty('--popup-height', 'auto');
  }

  function scheduleAutoSizeReset(node: HTMLElement, measuredWidth: number, measuredHeight: number): void {
    cancelAutoReset();
    const controller = new AbortController();
    autoResetAbort = controller;
    runOnceAnimationsFinish(() => {
      if (controller.signal.aborted || !root.open) return;
      setPopupAutoSizes(node);
      prevSize = {
        width: node.offsetWidth || measuredWidth,
        height: node.offsetHeight || measuredHeight,
      };
    }, controller.signal);
  }

  function syncDimensions(node: HTMLElement, animate = true): void {
    if (isMeasuring || !root.open) return;
    isMeasuring = true;
    sizeFrame.cancel();
    cancelAutoReset();

    const prevTransition = node.style.transition;
    try {
      const currentWidth = node.offsetWidth || prevSize.width;
      const currentHeight = node.offsetHeight || prevSize.height;
      node.style.transition = 'none';
      const measured = measureNaturalSize(node);

      if (measured.width <= 0 || measured.height <= 0) {
        if (currentWidth > 0 && currentHeight > 0) {
          setSharedFixedSize(node, currentWidth, currentHeight);
          void node.offsetWidth;
        }
        return;
      }

      const nextW = measured.width || currentWidth;
      const nextH = measured.height || currentHeight;

      // Animate from live starting size -> measured size after committing before-change style
      if (
        animate &&
        currentWidth > 0 &&
        currentHeight > 0 &&
        (currentWidth !== nextW || currentHeight !== nextH)
      ) {
        setSharedFixedSize(node, currentWidth, currentHeight);
        // First flush commits the starting pixel size with transitions disabled
        void node.offsetWidth;
        node.style.transition = prevTransition;
        // Second flush ensures the browser's before-change style has the real transition restored
        void node.offsetWidth;
        sizeFrame.request(() => {
          if (!root.open || !popupElement) return;
          setSharedFixedSize(node, nextW, nextH);
          scheduleAutoSizeReset(node, nextW, nextH);
        });
      } else {
        setSharedFixedSize(node, nextW, nextH);
        prevSize = { width: nextW, height: nextH };
      }
    } finally {
      node.style.transition = prevTransition;
      isMeasuring = false;
    }
  }

  // Stable observers for the open popup lifecycle (never torn down on value switches)
  $effect(() => {
    if (!root.open) {
      sizeFrame.cancel();
      resizeFrame.cancel();
      cancelAutoReset();
      prevSize = { width: 0, height: 0 };
      return undefined;
    }

    const node = popupElement;
    const viewport = root.viewportElement;
    if (!node) return undefined;

    // Observe content subtree inside Viewport for swaps & dynamic insertions (matching upstream)
    const observeTarget = viewport ?? node;
    let mo: MutationObserver | undefined;
    if (typeof MutationObserver !== 'undefined') {
      mo = new MutationObserver(() => syncDimensions(node, prevSize.width > 0 || node.offsetWidth > 0));
      mo.observe(observeTarget, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ['hidden'],
      });
    }

    // Track live pixel size via ResizeObserver for smooth interrupted transitions
    let ro: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        if (!isMeasuring && node.offsetWidth > 0 && node.offsetHeight > 0) {
          prevSize = { width: node.offsetWidth, height: node.offsetHeight };
        }
      });
      ro.observe(node);
    }

    // Re-measure on window resize
    const win = ownerWindow(node);
    const cleanupResize = addEventListener(win, 'resize', () => {
      resizeFrame.cancel();
      resizeFrame.request(() => syncDimensions(node, false));
    });

    return () => {
      mo?.disconnect();
      ro?.disconnect();
      cleanupResize();
      resizeFrame.cancel();
    };
  });

  // Trigger measurement when the active NavigationMenu item value changes
  $effect(() => {
    void root.value;
    const node = popupElement;
    if (node && root.open) {
      syncDimensions(node, prevSize.width > 0);
    }
  });

  const popupAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      popupElement = node;
      root.setPopupElement(node);
    });
    syncDimensions(node, false);
    return () => {
      sizeFrame.cancel();
      resizeFrame.cancel();
      cancelAutoReset();
      untrack(() => {
        if (popupElement === node) {
          popupElement = null;
          root.setPopupElement(null);
        }
      });
    };
  };

  const componentState = $derived<NavigationMenuPopupState>({
    open: root.open,
    side: positioner.side,
    align: positioner.align,
    transitionStatus: root.transitionStatus,
  });

  const renderProps = $derived([
    root.floatingInteractionProps,
    {
      id: root.popupId,
      ...FOCUSABLE_POPUP_PROPS,
      onpointerenter,
      onpointerleave,
      onfocusout,
    },
    getDisabledMountTransitionStyles(root.transitionStatus),
    restProps,
  ]);
</script>

{#if root.open}
  <FocusGuard onfocus={() => root.activeTriggerElement?.focus()} />
{/if}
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
{#if root.open}
  <FocusGuard onfocus={() => root.focusTriggerNext()} />
{/if}
