<script module lang="ts">
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { transitionStatusMapping } from '../../internals/stateAttributesMapping.js';
  import type { ToastRootState, ToastSwipeDirection } from '../types.js';

  export const toastRootStateAttributesMapping: StateAttributesMapping<ToastRootState> = {
    ...transitionStatusMapping,
    expanded(value) {
      return value ? { 'data-expanded': '' } : null;
    },
    limited(value) {
      return value ? { 'data-limited': '' } : null;
    },
    type(value) {
      return value ? { 'data-type': value } : null;
    },
    swiping(value) {
      return value ? { 'data-swiping': '' } : null;
    },
    swipeDirection(value) {
      return value ? { 'data-swipe-direction': value } : null;
    },
  };

  function getDisplacement(direction: ToastSwipeDirection, deltaX: number, deltaY: number): number {
    switch (direction) {
      case 'up':
        return -deltaY;
      case 'down':
        return deltaY;
      case 'left':
        return -deltaX;
      case 'right':
        return deltaX;
      default:
        return 0;
    }
  }
</script>

<script lang="ts" generics="Data extends object = any">
  import { flushSync as svelteFlushSync, untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createOpenChangeComplete } from '../../internals/createOpenChangeComplete.svelte.js';
  import { addEventListener } from '../../utils/addEventListener.js';
  import { getElementTransform } from '../../utils/getElementTransform.js';
  import { inertValue } from '../../utils/inertValue.js';
  import { ownerDocument } from '../../utils/owner.js';
  import { activeElement, closest, contains, getTarget } from '../../floating/utils/element.js';
  import {
    setToastRootContext,
    useToastProviderContext,
  } from '../ToastContext.svelte.js';
  import type { ToastRootProps } from '../types.js';

  const SWIPE_THRESHOLD = 40;
  const REVERSE_CANCEL_THRESHOLD = 10;
  const OPPOSITE_DIRECTION_DAMPING_FACTOR = 0.5;
  const MIN_DRAG_THRESHOLD = 1;
  const TOAST_SWIPE_IGNORE_SELECTOR = '[data-base-ui-swipe-ignore],[data-swipe-ignore]';

  let {
    toast,
    swipeDirection: swipeDirectionProp = ['down', 'right'],
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ToastRootProps<Data> = $props();

  const isAnchored = $derived(toast.positionerProps?.anchor !== undefined);

  const swipeDirections = $derived<Array<ToastSwipeDirection>>(
    isAnchored
      ? []
      : Array.isArray(swipeDirectionProp)
        ? swipeDirectionProp
        : [swipeDirectionProp],
  );

  const swipeEnabled = $derived(swipeDirections.length > 0);

  const store = useToastProviderContext();

  let currentSwipeDirection = $state<ToastSwipeDirection | undefined>(undefined);
  let isSwiping = $state(false);
  let isRealSwipe = $state(false);
  let dragOffset = $state({ x: 0, y: 0 });
  let initialTransform = $state({ x: 0, y: 0, scale: 1 });
  let titleId = $state<string | undefined>(undefined);
  let descriptionId = $state<string | undefined>(undefined);
  let lockedDirection = $state<'horizontal' | 'vertical' | null>(null);

  let rootEl = $state.raw<HTMLElement | null>(null);
  const rootRefObj = {
    get current() {
      return rootEl;
    },
  };

  let lastToastId: string | undefined = undefined;
  let dragStartPos = { x: 0, y: 0 };
  let initialTransformRef = { x: 0, y: 0, scale: 1 };
  let intendedSwipeDirection: ToastSwipeDirection | undefined = undefined;
  let maxSwipeDisplacement = 0;
  let cancelledSwipe = false;
  let swipeCancelBaseline = { x: 0, y: 0 };
  let isFirstPointerMove = false;
  let dragOffsetRef = { x: 0, y: 0 };
  let activePointerId: number | null = null;
  let dragAbortController: AbortController | null = null;

  const domIndex = $derived(store.toastIndex(toast.id));
  const visibleIndex = $derived(store.toastVisibleIndex(toast.id));
  const offsetY = $derived(store.toastOffsetY(toast.id));
  const focused = $derived(store.focused);
  const expanded = $derived(store.expanded);

  createOpenChangeComplete({
    open: () => toast.transitionStatus !== 'ending',
    getElement: () => rootEl,
    onComplete() {
      if (toast.transitionStatus === 'ending') {
        store.removeToast(toast.id);
      }
    },
  });

  function setResolvedDragOffset(nextDragOffset: { x: number; y: number }): void {
    dragOffsetRef = nextDragOffset;
    dragOffset = nextDragOffset;
  }

  function recalculateHeight(flush: boolean = false): void {
    const element = rootEl;
    if (!element) {
      return;
    }

    const previousHeight = element.style.height;
    element.style.height = 'auto';

    const height = element.offsetHeight;

    element.style.height = previousHeight;

    function update(): void {
      store.updateToastInternal(toast.id, {
        ref: rootRefObj,
        height,
        transitionStatus: undefined,
      });
    }

    if (flush) {
      try {
        svelteFlushSync(update);
      } catch {
        update();
      }
    } else {
      update();
    }
  }

  // Initialize the toast on mount, and reinitialize when it begins a new lifecycle:
  // re-adding an ending toast retains the same root instance, and index-keyed lists
  // can hand an existing instance a different toast.
  $effect(() => {
    const element = rootEl;
    const currentId = toast.id;
    const currentTransitionStatus = toast.transitionStatus;
    if (!element) {
      return;
    }

    const previousToastId = lastToastId;
    if (currentTransitionStatus !== 'starting' && previousToastId === currentId) {
      return;
    }

    untrack(() => {
      if (previousToastId !== undefined) {
        currentSwipeDirection = undefined;
        initialTransform = { x: 0, y: 0, scale: 1 };
        initialTransformRef = { x: 0, y: 0, scale: 1 };
        setResolvedDragOffset({ x: 0, y: 0 });
      }

      lastToastId = currentId;
      recalculateHeight();
    });
  });

  $effect(() => {
    return () => {
      dragAbortController?.abort();
    };
  });

  $effect(() => {
    const element = rootEl;
    if (!swipeEnabled || !element) {
      return undefined;
    }

    function preventDefaultTouchMove(event: TouchEvent): void {
      if (
        activePointerId === null ||
        !contains(element, getTarget(event) as HTMLElement | null)
      ) {
        return;
      }

      // Pointermove preventDefault is not enough on iOS; this
      // non-passive touchmove listener blocks native scrolling while dragging.
      event.preventDefault();
    }

    return addEventListener(element, 'touchmove', preventDefaultTouchMove, { passive: false });
  });

  function applyDirectionalDamping(deltaX: number, deltaY: number): { x: number; y: number } {
    const damp = (delta: number) =>
      delta > 0
        ? delta ** OPPOSITE_DIRECTION_DAMPING_FACTOR
        : -(Math.abs(delta) ** OPPOSITE_DIRECTION_DAMPING_FACTOR);

    const dampX =
      (deltaX > 0 && !swipeDirections.includes('right')) ||
      (deltaX < 0 && !swipeDirections.includes('left'));
    const dampY =
      (deltaY > 0 && !swipeDirections.includes('down')) ||
      (deltaY < 0 && !swipeDirections.includes('up'));

    return {
      x: dampX ? damp(deltaX) : deltaX,
      y: dampY ? damp(deltaY) : deltaY,
    };
  }

  function handleSwipeEnd(event: PointerEvent): void {
    if (event.pointerId !== activePointerId) {
      return;
    }

    activePointerId = null;
    dragAbortController?.abort();
    dragAbortController = null;
    isSwiping = false;
    isRealSwipe = false;
    lockedDirection = null;

    const resolvedInitialTransform = initialTransformRef;

    if (event.type === 'pointercancel' || cancelledSwipe) {
      setResolvedDragOffset({ x: resolvedInitialTransform.x, y: resolvedInitialTransform.y });
      currentSwipeDirection = undefined;
      return;
    }

    const resolvedDragOffset = dragOffsetRef;
    const deltaX = resolvedDragOffset.x - resolvedInitialTransform.x;
    const deltaY = resolvedDragOffset.y - resolvedInitialTransform.y;
    let dismissDirection: ToastSwipeDirection | undefined;

    for (const direction of swipeDirections) {
      if (getDisplacement(direction, deltaX, deltaY) > SWIPE_THRESHOLD) {
        dismissDirection = direction;
        break;
      }
    }

    if (dismissDirection) {
      currentSwipeDirection = dismissDirection;
      store.closeToast(toast.id);
    } else {
      setResolvedDragOffset({ x: resolvedInitialTransform.x, y: resolvedInitialTransform.y });
      currentSwipeDirection = undefined;
    }
  }

  function handlePointerDown(event: PointerEvent): void {
    if (event.button !== 0) {
      return;
    }

    if (event.pointerType === 'touch') {
      store.pauseTimers();
    }

    const target = getTarget(event) as HTMLElement | null;

    const isInteractiveElement = closest(
      target,
      `button,a,input,textarea,[role="button"],${TOAST_SWIPE_IGNORE_SELECTOR}`,
    );

    if (isInteractiveElement) {
      return;
    }

    cancelledSwipe = false;
    intendedSwipeDirection = undefined;
    maxSwipeDisplacement = 0;
    activePointerId = event.pointerId;
    dragStartPos = { x: event.clientX, y: event.clientY };
    swipeCancelBaseline = dragStartPos;

    const element = event.currentTarget as HTMLElement;

    const transform = getElementTransform(element);
    initialTransformRef = transform;
    initialTransform = transform;
    setResolvedDragOffset({
      x: transform.x,
      y: transform.y,
    });

    store.set('hovering', true);
    isSwiping = true;
    isRealSwipe = false;
    lockedDirection = null;
    isFirstPointerMove = true;

    dragAbortController?.abort();
    const controller = new AbortController();
    dragAbortController = controller;

    const doc = ownerDocument(element);
    doc.addEventListener('pointerup', handleSwipeEnd, { signal: controller.signal });
    doc.addEventListener('pointercancel', handleSwipeEnd, { signal: controller.signal });

    try {
      element.setPointerCapture?.(event.pointerId);
    } catch {
      // Synthetic events may not have an active pointer id
    }
  }

  function handlePointerMove(event: PointerEvent): void {
    if (event.pointerId !== activePointerId) {
      return;
    }

    // Prevent text selection on Safari
    event.preventDefault();

    if (isFirstPointerMove) {
      // Adjust the starting position to the current position on the first move
      // to account for the delay between pointerdown and the first pointermove on iOS.
      dragStartPos = { x: event.clientX, y: event.clientY };
      isFirstPointerMove = false;
    }

    const { clientY, clientX, movementX, movementY } = event;

    if (
      (movementY < 0 && clientY > swipeCancelBaseline.y) ||
      (movementY > 0 && clientY < swipeCancelBaseline.y)
    ) {
      swipeCancelBaseline = { x: swipeCancelBaseline.x, y: clientY };
    }

    if (
      (movementX < 0 && clientX > swipeCancelBaseline.x) ||
      (movementX > 0 && clientX < swipeCancelBaseline.x)
    ) {
      swipeCancelBaseline = { x: clientX, y: swipeCancelBaseline.y };
    }

    const deltaX = clientX - dragStartPos.x;
    const deltaY = clientY - dragStartPos.y;
    const cancelDeltaY = clientY - swipeCancelBaseline.y;
    const cancelDeltaX = clientX - swipeCancelBaseline.x;

    let resolvedLockedDirection = lockedDirection;

    if (!isRealSwipe) {
      const movementDistance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
      if (movementDistance >= MIN_DRAG_THRESHOLD) {
        isRealSwipe = true;
        const hasHorizontal = swipeDirections.includes('left') || swipeDirections.includes('right');
        const hasVertical = swipeDirections.includes('up') || swipeDirections.includes('down');
        if (hasHorizontal && hasVertical) {
          const absX = Math.abs(deltaX);
          const absY = Math.abs(deltaY);
          resolvedLockedDirection = absX > absY ? 'horizontal' : 'vertical';
          lockedDirection = resolvedLockedDirection;
        }
      }
    }

    let candidate: ToastSwipeDirection | undefined;
    if (!intendedSwipeDirection) {
      if (resolvedLockedDirection === 'vertical') {
        if (deltaY > 0) {
          candidate = 'down';
        } else if (deltaY < 0) {
          candidate = 'up';
        }
      } else if (resolvedLockedDirection === 'horizontal') {
        if (deltaX > 0) {
          candidate = 'right';
        } else if (deltaX < 0) {
          candidate = 'left';
        }
      } else if (Math.abs(deltaX) >= Math.abs(deltaY)) {
        candidate = deltaX > 0 ? 'right' : 'left';
      } else {
        candidate = deltaY > 0 ? 'down' : 'up';
      }

      if (candidate && swipeDirections.includes(candidate)) {
        intendedSwipeDirection = candidate;
        maxSwipeDisplacement = getDisplacement(candidate, deltaX, deltaY);
        currentSwipeDirection = candidate;
      }
    } else {
      const direction = intendedSwipeDirection;
      const currentDisplacement = getDisplacement(direction, cancelDeltaX, cancelDeltaY);

      if (currentDisplacement > SWIPE_THRESHOLD) {
        cancelledSwipe = false;
        currentSwipeDirection = direction;
      } else if (
        !(swipeDirections.includes('left') && swipeDirections.includes('right')) &&
        !(swipeDirections.includes('up') && swipeDirections.includes('down')) &&
        maxSwipeDisplacement - currentDisplacement >= REVERSE_CANCEL_THRESHOLD
      ) {
        // Mark that a change-of-mind has occurred
        cancelledSwipe = true;
      }
    }

    const dampedDelta = applyDirectionalDamping(deltaX, deltaY);
    let newOffsetX = initialTransformRef.x;
    let newOffsetY = initialTransformRef.y;

    const hasHorizontalDir = swipeDirections.includes('left') || swipeDirections.includes('right');
    const hasVerticalDir = swipeDirections.includes('up') || swipeDirections.includes('down');

    if (resolvedLockedDirection !== 'vertical' && hasHorizontalDir) {
      newOffsetX += dampedDelta.x;
    }

    if (resolvedLockedDirection !== 'horizontal' && hasVerticalDir) {
      newOffsetY += dampedDelta.y;
    }

    setResolvedDragOffset({ x: newOffsetX, y: newOffsetY });
  }

  function handleKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      if (!rootEl || !contains(rootEl, activeElement(ownerDocument(rootEl)))) {
        return;
      }

      store.closeToast(toast.id);
    }
  }

  setToastRootContext({
    get toast() {
      return toast;
    },
    get titleId() {
      return titleId;
    },
    get descriptionId() {
      return descriptionId;
    },
    get visibleIndex() {
      return visibleIndex;
    },
    get expanded() {
      return expanded;
    },
    setTitleId(id) {
      titleId = id;
    },
    clearTitleId(id) {
      if (titleId === id) {
        titleId = undefined;
      }
    },
    setDescriptionId(id) {
      descriptionId = id;
    },
    clearDescriptionId(id) {
      if (descriptionId === id) {
        descriptionId = undefined;
      }
    },
    recalculateHeight,
  });

  const rootAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      rootEl = node;
    });
    return () => {
      untrack(() => {
        if (rootEl === node) {
          rootEl = null;
        }
      });
    };
  };

  const isHighPriority = $derived(toast.priority === 'high');

  const componentState = $derived<ToastRootState>({
    transitionStatus: toast.transitionStatus,
    expanded,
    limited: toast.limited || false,
    type: toast.type,
    swiping: isSwiping,
    swipeDirection: currentSwipeDirection,
  });

  const dragStyles = $derived.by(() => {
    const deltaX = dragOffset.x - initialTransform.x;
    const deltaY = dragOffset.y - initialTransform.y;

    return {
      transition: isSwiping ? 'none' : undefined,
      transform: isSwiping
        ? `translateX(${dragOffset.x}px) translateY(${dragOffset.y}px) scale(${initialTransform.scale})`
        : undefined,
      '--toast-swipe-movement-x': `${deltaX}px`,
      '--toast-swipe-movement-y': `${deltaY}px`,
    };
  });

  const renderProps = $derived([
    {
      role: isHighPriority ? 'alertdialog' : 'dialog',
      tabindex: 0,
      'aria-modal': false,
      'aria-labelledby': titleId,
      'aria-describedby': descriptionId,
      'aria-hidden': isHighPriority && !focused ? true : undefined,
      onpointerdown: swipeEnabled ? handlePointerDown : undefined,
      onpointermove: swipeEnabled ? handlePointerMove : undefined,
      onpointerup: swipeEnabled ? handleSwipeEnd : undefined,
      onpointercancel: swipeEnabled ? handleSwipeEnd : undefined,
      onkeydown: handleKeyDown,
      inert: inertValue(toast.limited),
      style: {
        ...dragStyles,
        '--toast-index': String(toast.transitionStatus === 'ending' ? domIndex : visibleIndex),
        '--toast-offset-y': `${offsetY}px`,
        '--toast-height': toast.height ? `${toast.height}px` : undefined,
      },
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={toastRootStateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={rootAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
