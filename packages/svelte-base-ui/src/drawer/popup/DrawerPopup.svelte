<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createOpenChangeComplete } from '../../internals/createOpenChangeComplete.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { FloatingFocusManager } from '../../floating/index.js';
  import { popupTransitionStateMapping } from '../../utils/popupStateMapping.js';
  import {
    createDefaultInitialFocus,
    FOCUSABLE_POPUP_PROPS,
    getDisabledMountTransitionStyles,
  } from '../../utils/popups/popupHelpers.js';
  import { useDialogRootContext } from '../../dialog/root/DialogRootContext.svelte.js';
  import {
    useDrawerRootContext,
    useDrawerVirtualKeyboardContext,
  } from '../DrawerContext.svelte.js';
  import type { DrawerPopupProps, DrawerPopupState } from '../types.js';

  const SWIPE_THRESHOLD = 40;
  const VELOCITY_THRESHOLD = 0.5;

  const popupMapping: StateAttributesMapping<DrawerPopupState> = {
    ...popupTransitionStateMapping,
    nestedDrawerOpen(value) {
      return value ? { 'data-nested-drawer-open': '' } : null;
    },
    swiping(value) {
      return value ? { 'data-swiping': '' } : null;
    },
    expanded(value) {
      return value ? { 'data-expanded': '' } : null;
    },
    swipeDirection(value) {
      return value ? { 'data-swipe-direction': value } : null;
    },
  };

  let {
    initialFocus,
    finalFocus = true,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: DrawerPopupProps = $props();

  const dialog = useDialogRootContext();
  const drawer = useDrawerRootContext();
  const vk = useDrawerVirtualKeyboardContext();

  let popupElement = $state.raw<HTMLElement | null>(null);
  let swipeX = $state(0);
  let swipeY = $state(0);

  let dragStartX = 0;
  let dragStartY = 0;
  let dragStartTime = 0;
  let isDragging = false;
  let activePointerId: number | null = null;

  createOpenChangeComplete({
    enabled: () => dialog.open,
    open: () => dialog.open,
    getElement: () => popupElement,
    onComplete() {
      if (dialog.open) {
        dialog.context.onOpenChangeComplete?.(true);
      }
    },
  });

  // Measure popup height via ResizeObserver
  $effect(() => {
    const el = popupElement;
    if (!el || typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    const ro = new ResizeObserver(() => {
      drawer.onPopupHeightChange(el.offsetHeight);
    });
    ro.observe(el);
    drawer.onPopupHeightChange(el.offsetHeight);
    return () => {
      ro.disconnect();
    };
  });

  function isDismissAxis(dx: number, dy: number): boolean {
    const dir = drawer.swipeDirection;
    if (dir === 'down' || dir === 'up') {
      return Math.abs(dy) >= Math.abs(dx);
    }
    return Math.abs(dx) >= Math.abs(dy);
  }

  function handlePointerDown(event: PointerEvent): void {
    if (event.button !== 0 || dialog.disablePointerDismissal) {
      return;
    }
    activePointerId = event.pointerId;
    dragStartX = event.clientX;
    dragStartY = event.clientY;
    dragStartTime = Date.now();
    isDragging = true;
  }

  function handlePointerMove(event: PointerEvent): void {
    if (!isDragging || event.pointerId !== activePointerId) {
      return;
    }
    const dx = event.clientX - dragStartX;
    const dy = event.clientY - dragStartY;
    if (!drawer.swiping && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) {
      if (!isDismissAxis(dx, dy)) {
        isDragging = false;
        return;
      }
      drawer.setSwiping(true);
      try {
        popupElement?.setPointerCapture?.(event.pointerId);
      } catch {
        // Ignore capture errors in synthetic events
      }
    }

    if (!drawer.swiping) {
      return;
    }

    const dir = drawer.swipeDirection;
    const size =
      dir === 'down' || dir === 'up'
        ? Math.max(1, popupElement?.offsetHeight ?? 300)
        : Math.max(1, popupElement?.offsetWidth ?? 300);

    let clampedX = 0;
    let clampedY = 0;
    let progress: number;
    if (dir === 'down') {
      clampedY = Math.max(0, dy);
      progress = Math.min(1, clampedY / size);
    } else if (dir === 'up') {
      clampedY = Math.min(0, dy);
      progress = Math.min(1, -clampedY / size);
    } else if (dir === 'right') {
      clampedX = Math.max(0, dx);
      progress = Math.min(1, clampedX / size);
    } else {
      clampedX = Math.min(0, dx);
      progress = Math.min(1, -clampedX / size);
    }

    swipeX = clampedX;
    swipeY = clampedY;
    drawer.setSwipeProgress(progress);
  }

  function finishDrag(event: PointerEvent): void {
    if (!isDragging || event.pointerId !== activePointerId) {
      return;
    }
    isDragging = false;
    activePointerId = null;
    try {
      if (popupElement?.hasPointerCapture?.(event.pointerId)) {
        popupElement.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignore release errors
    }

    if (!drawer.swiping) {
      return;
    }

    const elapsed = Math.max(1, Date.now() - dragStartTime);
    const dir = drawer.swipeDirection;
    const distance =
      dir === 'down'
        ? swipeY
        : dir === 'up'
          ? -swipeY
          : dir === 'right'
            ? swipeX
            : -swipeX;
    const velocity = distance / elapsed;

    drawer.setSwiping(false);
    swipeX = 0;
    swipeY = 0;
    drawer.setSwipeProgress(0);

    if (distance >= SWIPE_THRESHOLD || velocity >= VELOCITY_THRESHOLD) {
      dialog.setOpen(false, createChangeEventDetails(REASONS.swipe, event) as any);
    }
  }

  const popupAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      popupElement = node;
      dialog.setPopupElement(node);
    });
    return () => {
      untrack(() => {
        if (popupElement === node) {
          popupElement = null;
          dialog.setPopupElement(null);
        }
      });
    };
  };

  const resolvedInitialFocus = $derived(
    initialFocus === undefined
      ? createDefaultInitialFocus(() => popupElement)
      : initialFocus,
  );

  const expanded = $derived(
    drawer.snapPoints != null &&
      drawer.snapPoints.length > 0 &&
      Object.is(drawer.activeSnapPoint, drawer.snapPoints[drawer.snapPoints.length - 1]),
  );

  const componentState = $derived<DrawerPopupState>({
    open: dialog.open,
    nested: dialog.nested,
    nestedDrawerOpen: drawer.hasNestedDrawer || dialog.nestedDialogOpen,
    swiping: drawer.swiping,
    expanded,
    swipeDirection: drawer.swipeDirection,
    transitionStatus: dialog.transitionStatus,
  });

  const renderProps = $derived([
    dialog.floatingInteractionProps,
    {
      id: dialog.floatingId,
      role: 'dialog',
      'aria-modal': dialog.modal === true ? 'true' : undefined,
      'aria-labelledby': dialog.titleElementId,
      'aria-describedby': dialog.descriptionElementId,
      hidden: !dialog.mounted,
      onpointerdown: handlePointerDown,
      onpointermove: handlePointerMove,
      onpointerup: finishDrag,
      onpointercancel: finishDrag,
      style: {
        '--nested-drawers': String(dialog.nestedOpenDialogCount),
        '--drawer-swipe-movement-x': `${swipeX}px`,
        '--drawer-swipe-movement-y': `${swipeY}px`,
        '--drawer-swipe-progress': String(drawer.swipeProgress),
        '--drawer-height': `${drawer.popupHeight}px`,
        '--drawer-frontmost-height': `${drawer.frontmostHeight}px`,
        ...(vk ? { '--drawer-virtual-keyboard-height': `${vk.keyboardHeight}px` } : {}),
      },
      ...FOCUSABLE_POPUP_PROPS,
    },
    getDisabledMountTransitionStyles(dialog.transitionStatus),
    restProps,
  ]);
</script>

<FloatingFocusManager
  context={dialog.floatingRootContext}
  openInteractionType={dialog.openMethod}
  modal={dialog.modal !== false}
  disabled={!dialog.mounted}
  initialFocus={resolvedInitialFocus}
  returnFocus={finalFocus}
  closeOnFocusOut={dialog.modal === false}
  restoreFocus="popup"
>
  <Render
    defaultTagName="div"
    {render}
    state={componentState}
    stateAttributesMapping={popupMapping}
    class={classProp}
    style={styleProp}
    bind:ref
    attachment={popupAttachment}
    props={renderProps}
  >
    {@render children?.()}
  </Render>
</FloatingFocusManager>
