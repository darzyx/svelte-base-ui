<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { Timeout } from '../../utils/timeout.svelte.js';
  import { ownerDocument } from '../../utils/owner.js';
  import { addEventListener } from '../../utils/addEventListener.js';
  import { contains, getTarget, stopEvent } from '../../floating/index.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { pressableTriggerOpenStateMapping } from '../../utils/popupStateMapping.js';
  import { useMenuRootContext } from '../../menu/MenuContext.svelte.js';
  import { findRootOwnerId } from '../../menu/utils/findRootOwnerId.js';
  import { useContextMenuRootContext } from '../ContextMenuContext.svelte.js';
  import type { ContextMenuTriggerProps, ContextMenuTriggerState } from '../types.js';

  const LONG_PRESS_DELAY = 500;

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ContextMenuTriggerProps = $props();

  const ctx = useContextMenuRootContext();
  const store = useMenuRootContext();

  let triggerElement = $state.raw<HTMLElement | null>(null);
  let touchPosition: { x: number; y: number } | null = null;
  let allowMouseUp = false;
  let mouseUpAbortController: AbortController | null = null;

  const longPressTimeout = new Timeout();
  const allowMouseUpTimeout = new Timeout();

  function handleLongPress(x: number, y: number, event: MouseEvent | TouchEvent): void {
    const isTouchEvent = event.type.startsWith('touch');
    ctx.setInitialCursorPoint({ x, y });
    ctx.setAnchor({
      getBoundingClientRect() {
        const w = isTouchEvent ? 10 : 0;
        const h = isTouchEvent ? 10 : 0;
        if (typeof DOMRect !== 'undefined' && typeof DOMRect.fromRect === 'function') {
          return DOMRect.fromRect({ width: w, height: h, x, y });
        }
        return {
          x,
          y,
          top: y,
          left: x,
          right: x + w,
          bottom: y + h,
          width: w,
          height: h,
          toJSON() {
            return {};
          },
        } as DOMRect;
      },
    });

    allowMouseUp = false;
    store.openMethod = isTouchEvent ? 'touch' : 'mouse';
    store.setOpen(true, createChangeEventDetails(REASONS.triggerPress, event));

    allowMouseUpTimeout.start(LONG_PRESS_DELAY, () => {
      allowMouseUp = true;
    });
  }

  function oncontextmenu(event: MouseEvent): void {
    if (store.disabled) return;
    store.allowMouseUpTrigger = true;
    stopEvent(event);
    handleLongPress(event.clientX, event.clientY, event);

    const doc = ownerDocument(triggerElement);
    mouseUpAbortController?.abort();
    const controller = new AbortController();
    mouseUpAbortController = controller;

    doc.addEventListener(
      'mouseup',
      (mouseEvent) => {
        allowMouseUpTimeout.clear();

        const target = getTarget(mouseEvent) as Element | null;
        const isInsideMenu =
          contains(store.positionerElement, target) ||
          contains(store.popupElement, target) ||
          (target != null && findRootOwnerId(target) === store.rootId);

        if (isInsideMenu) {
          // Defer clearing so Svelte's delegated document mouseup listener on Menu.Item
          // (which may have been registered after this listener) can read allowMouseUpTrigger.
          queueMicrotask(() => {
            store.allowMouseUpTrigger = false;
          });
        } else {
          store.allowMouseUpTrigger = false;
        }

        if (!allowMouseUp) return;
        allowMouseUp = false;

        if (isInsideMenu) {
          return;
        }
        store.setOpen(false, createChangeEventDetails(REASONS.cancelOpen, mouseEvent));
      },
      { once: true, signal: controller.signal },
    );
  }

  function cancelLongPress(): void {
    longPressTimeout.clear();
    touchPosition = null;
  }

  function ontouchstart(event: TouchEvent): void {
    if (store.disabled) {
      cancelLongPress();
      return;
    }
    store.allowMouseUpTrigger = false;
    if (event.touches.length !== 1) {
      cancelLongPress();
      return;
    }
    event.stopPropagation();
    const touch = event.touches[0]!;
    const pos = { x: touch.clientX, y: touch.clientY };
    touchPosition = pos;
    longPressTimeout.start(LONG_PRESS_DELAY, () => {
      handleLongPress(pos.x, pos.y, event);
    });
  }

  function ontouchmove(event: TouchEvent): void {
    if (event.touches.length !== 1) {
      cancelLongPress();
      return;
    }
    if (longPressTimeout.isStarted() && touchPosition) {
      const touch = event.touches[0]!;
      const dx = Math.abs(touch.clientX - touchPosition.x);
      const dy = Math.abs(touch.clientY - touchPosition.y);
      if (dx > 10 || dy > 10) {
        cancelLongPress();
      }
    }
  }

  $effect(() => () => {
    longPressTimeout.clear();
    allowMouseUpTimeout.clear();
    mouseUpAbortController?.abort();
  });

  const triggerAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      triggerElement = node;
    });
    const doc = ownerDocument(node);
    const cleanupDoc = addEventListener(doc, 'contextmenu', (event) => {
      if (store.disabled) return;
      const target = getTarget(event) as Element | null;
      if (
        contains(node, target) ||
        contains(ctx.internalBackdropElement, target) ||
        contains(ctx.backdropElement, target)
      ) {
        event.preventDefault();
      }
    });
    return () => {
      cleanupDoc();
      untrack(() => {
        if (triggerElement === node) {
          triggerElement = null;
        }
      });
    };
  };

  const componentState = $derived<ContextMenuTriggerState>({
    open: store.open,
  });

  const renderProps = $derived([
    {
      oncontextmenu,
      ontouchstart,
      ontouchmove,
      ontouchend: cancelLongPress,
      ontouchcancel: cancelLongPress,
      style: {
        WebkitTouchCallout: 'none',
      },
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={pressableTriggerOpenStateMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={triggerAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
