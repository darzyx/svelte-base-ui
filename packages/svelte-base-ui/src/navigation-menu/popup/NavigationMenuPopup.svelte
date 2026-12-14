<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createOpenChangeComplete } from '../../internals/createOpenChangeComplete.svelte.js';
  import { REASONS } from '../../internals/reasons.js';
  import { contains, FocusGuard } from '../../floating/index.js';
  import { getCssDimensions } from '../../utils/getCssDimensions.js';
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

  function syncDimensions(node: HTMLElement): void {
    if (isMeasuring) return;
    isMeasuring = true;
    try {
      // Temporarily resolve custom properties to `auto` so `width: var(--popup-width)`
      // (with or without fallback) releases its previous fixed size before measuring.
      node.style.setProperty('--popup-width', 'auto');
      node.style.setProperty('--popup-height', 'auto');
      root.positionerElement?.style.setProperty('--positioner-width', 'auto');
      root.positionerElement?.style.setProperty('--positioner-height', 'auto');

      const dims = getCssDimensions(node);
      if (dims.width > 0) {
        node.style.setProperty('--popup-width', `${dims.width}px`);
        root.positionerElement?.style.setProperty('--positioner-width', `${dims.width}px`);
      } else {
        node.style.removeProperty('--popup-width');
        root.positionerElement?.style.removeProperty('--positioner-width');
      }
      if (dims.height > 0) {
        node.style.setProperty('--popup-height', `${dims.height}px`);
        root.positionerElement?.style.setProperty('--positioner-height', `${dims.height}px`);
      } else {
        node.style.removeProperty('--popup-height');
        root.positionerElement?.style.removeProperty('--positioner-height');
      }
    } finally {
      isMeasuring = false;
    }
  }

  $effect(() => {
    void root.value;
    const node = popupElement;
    const viewport = root.viewportElement;
    if (!node || !root.open) return undefined;

    syncDimensions(node);

    // Re-measure after NavigationMenu.Content moves its DOM node into the Viewport
    const observeTarget = viewport ?? node;
    let mo: MutationObserver | undefined;
    if (typeof MutationObserver !== 'undefined') {
      mo = new MutationObserver(() => syncDimensions(node));
      mo.observe(observeTarget, { childList: true });
    }
    return () => {
      mo?.disconnect();
    };
  });

  const popupAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      popupElement = node;
      root.setPopupElement(node);
    });
    syncDimensions(node);
    return () => {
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
