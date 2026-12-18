<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { contains } from '../../utils/shadowDom.js';
  import { Timeout } from '../../utils/timeout.svelte.js';
  import { SCROLL_TIMEOUT } from '../constants.js';
  import { getOffset } from '../utils/getOffset.js';
  import {
    scrollAreaOverflowStateMapping,
    setScrollAreaRootContext,
    type ScrollAreaCoords,
    type ScrollAreaHiddenState,
    type ScrollAreaOverflowEdges,
  } from '../ScrollAreaContext.svelte.js';
  import type {
    OverflowEdgeThreshold,
    ScrollAreaRootProps,
    ScrollAreaRootState,
  } from '../types.js';

  function normalizeOverflowEdgeThreshold(threshold: OverflowEdgeThreshold | undefined) {
    const thresholds =
      typeof threshold === 'number'
        ? { xStart: threshold, xEnd: threshold, yStart: threshold, yEnd: threshold }
        : threshold;

    return {
      xStart: Math.max(0, thresholds?.xStart || 0),
      xEnd: Math.max(0, thresholds?.xEnd || 0),
      yStart: Math.max(0, thresholds?.yStart || 0),
      yEnd: Math.max(0, thresholds?.yEnd || 0),
    };
  }

  let {
    overflowEdgeThreshold: overflowEdgeThresholdProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: ScrollAreaRootProps = $props();

  const rootId = $props.id();

  const overflowEdgeThreshold = $derived(normalizeOverflowEdgeThreshold(overflowEdgeThresholdProp));

  const scrollYTimeout = Timeout.create();
  const scrollXTimeout = Timeout.create();

  $effect(() => () => {
    scrollXTimeout.clear();
    scrollYTimeout.clear();
  });

  let hovering = $state(false);
  let scrollingX = $state(false);
  let scrollingY = $state(false);
  let touchModality = $state(false);
  let hasMeasuredScrollbar = $state(false);

  let cornerWidth = $state(0);
  let cornerHeight = $state(0);
  let thumbWidth = $state(0);
  let thumbHeight = $state(0);

  let overflowXStart = $state(false);
  let overflowXEnd = $state(false);
  let overflowYStart = $state(false);
  let overflowYEnd = $state(false);

  let hiddenX = $state(true);
  let hiddenY = $state(true);
  let hiddenCorner = $state(true);

  let rootEl: HTMLElement | null = null;
  const viewportRef = { current: null as HTMLElement | null };
  const scrollbarYRef = { current: null as HTMLElement | null };
  const scrollbarXRef = { current: null as HTMLElement | null };
  const thumbYRef = { current: null as HTMLElement | null };
  const thumbXRef = { current: null as HTMLElement | null };
  const cornerRef = { current: null as HTMLElement | null };

  let activePointerId: number | null = null;
  // The drag's axis, with its pointer coordinate and scroll offset at the press.
  let draggingVertical = true;
  let startPointer = 0;
  let startScroll = 0;
  let scrollPosition: ScrollAreaCoords = { x: 0, y: 0 };
  let savedSnapType: string | null = null;

  function startScrolling(vertical: boolean): void {
    if (vertical) {
      scrollingY = true;
      scrollYTimeout.start(SCROLL_TIMEOUT, () => {
        scrollingY = false;
      });
    } else {
      scrollingX = true;
      scrollXTimeout.start(SCROLL_TIMEOUT, () => {
        scrollingX = false;
      });
    }
  }

  function getDraggedThumb(): HTMLElement | null {
    return (draggingVertical ? thumbYRef : thumbXRef).current;
  }

  function handleScroll(viewportEl: HTMLElement): void {
    const { x, y } = scrollPosition;
    const { scrollLeft, scrollTop } = viewportEl;

    scrollPosition = { x: scrollLeft, y: scrollTop };

    if (scrollTop !== y) {
      startScrolling(true);
    }

    if (scrollLeft !== x) {
      startScrolling(false);
    }
  }

  function disableViewportSnap(): void {
    const viewportEl = viewportRef.current;
    if (viewportEl && savedSnapType === null) {
      savedSnapType = viewportEl.style.scrollSnapType;
      viewportEl.style.scrollSnapType = 'none';
    }
  }

  function handlePointerDown(event: PointerEvent): void {
    if (event.button !== 0) {
      return;
    }

    // A live drag holds capture for the active pointer — ignore other pointers.
    // No capture means the release went missing entirely (silent capture drop
    // with an id that never reappears, e.g. a lost touch contact), so let the
    // new pointer take over the latch instead of leaving dragging dead.
    if (activePointerId !== null && getDraggedThumb()?.hasPointerCapture?.(activePointerId)) {
      return;
    }

    const targetEl = event.currentTarget as Element | null;
    const vertical = targetEl?.getAttribute('data-orientation') !== 'horizontal';

    activePointerId = event.pointerId;
    draggingVertical = vertical;
    startPointer = vertical ? event.clientY : event.clientX;

    const viewportEl = viewportRef.current;
    if (viewportEl) {
      startScroll = vertical ? viewportEl.scrollTop : viewportEl.scrollLeft;
      disableViewportSnap();
    }

    const thumb = getDraggedThumb();
    if (thumb && typeof thumb.setPointerCapture === 'function') {
      try {
        thumb.setPointerCapture(event.pointerId);
      } catch {
        // Ignore synthetic events without an active browser pointer
      }
    }
  }

  function handlePointerUp(event: PointerEvent): void {
    if (event.pointerId !== activePointerId) {
      return;
    }

    activePointerId = null;
    if (draggingVertical) {
      scrollingY = false;
      scrollYTimeout.clear();
    } else {
      scrollingX = false;
      scrollXTimeout.clear();
    }

    if (savedSnapType !== null) {
      if (viewportRef.current) {
        viewportRef.current.style.scrollSnapType = savedSnapType;
      }
      savedSnapType = null;
    }

    const thumb = getDraggedThumb();
    if (
      thumb &&
      typeof thumb.hasPointerCapture === 'function' &&
      thumb.hasPointerCapture(event.pointerId)
    ) {
      try {
        thumb.releasePointerCapture(event.pointerId);
      } catch {
        // Ignore
      }
    }
  }

  function handlePointerMove(event: PointerEvent): void {
    if (event.pointerId !== activePointerId) {
      return;
    }

    if (event.buttons % 2 === 0) {
      handlePointerUp(event);
      return;
    }

    const vertical = draggingVertical;
    const viewportEl = viewportRef.current;
    const thumbEl = getDraggedThumb();
    const scrollbarEl = (vertical ? scrollbarYRef : scrollbarXRef).current;
    if (!viewportEl || !thumbEl || !scrollbarEl) {
      return;
    }

    const axis = vertical ? 'y' : 'x';
    const scrollbarOffset = getOffset(scrollbarEl, 'padding', axis);
    const thumbOffset = getOffset(thumbEl, 'margin', axis);
    const thumbSizePx = vertical ? thumbEl.offsetHeight : thumbEl.offsetWidth;
    const trackSize = vertical ? scrollbarEl.offsetHeight : scrollbarEl.offsetWidth;
    const maxThumbOffset = trackSize - thumbSizePx - scrollbarOffset - thumbOffset;
    const delta = (vertical ? event.clientY : event.clientX) - startPointer;
    const scrollRatio = maxThumbOffset <= 0 ? 0 : delta / maxThumbOffset;

    const scrollableSize = vertical ? viewportEl.scrollHeight : viewportEl.scrollWidth;
    const viewportSize = vertical ? viewportEl.clientHeight : viewportEl.clientWidth;
    const nextScroll = startScroll + scrollRatio * (scrollableSize - viewportSize);

    if (vertical) {
      viewportEl.scrollTop = nextScroll;
    } else {
      viewportEl.scrollLeft = nextScroll;
    }
    event.preventDefault();

    startScrolling(vertical);
  }

  function handleTouchModalityChange(event: PointerEvent): void {
    touchModality = event.pointerType === 'touch';
  }

  function handlePointerEnterOrMove(event: PointerEvent): void {
    handleTouchModalityChange(event);

    if (event.pointerType !== 'touch') {
      const isTargetRootChild = contains(rootEl, event.target as Element | null);
      hovering = isTargetRootChild;
    }
  }

  const rootAttachment: Attachment<HTMLElement> = (node) => {
    rootEl = node;
    return () => {
      if (rootEl === node) {
        rootEl = null;
      }
    };
  };

  const componentState = $derived<ScrollAreaRootState>({
    scrolling: scrollingX || scrollingY,
    hasOverflowX: !hiddenX,
    hasOverflowY: !hiddenY,
    overflowXStart,
    overflowXEnd,
    overflowYStart,
    overflowYEnd,
    cornerHidden: hiddenCorner,
  });

  setScrollAreaRootContext({
    get rootId() {
      return rootId;
    },
    get hovering() {
      return hovering;
    },
    get scrollingX() {
      return scrollingX;
    },
    get scrollingY() {
      return scrollingY;
    },
    get touchModality() {
      return touchModality;
    },
    get hasMeasuredScrollbar() {
      return hasMeasuredScrollbar;
    },
    get hiddenX() {
      return hiddenX;
    },
    get hiddenY() {
      return hiddenY;
    },
    get cornerHidden() {
      return hiddenCorner;
    },
    get hasOverflowX() {
      return !hiddenX;
    },
    get hasOverflowY() {
      return !hiddenY;
    },
    get overflowXStart() {
      return overflowXStart;
    },
    get overflowXEnd() {
      return overflowXEnd;
    },
    get overflowYStart() {
      return overflowYStart;
    },
    get overflowYEnd() {
      return overflowYEnd;
    },
    get thumbWidth() {
      return thumbWidth;
    },
    get thumbHeight() {
      return thumbHeight;
    },
    get cornerWidth() {
      return cornerWidth;
    },
    get cornerHeight() {
      return cornerHeight;
    },
    get overflowEdgeThreshold() {
      return overflowEdgeThreshold;
    },
    get state() {
      return componentState;
    },
    viewportRef,
    scrollbarYRef,
    scrollbarXRef,
    thumbYRef,
    thumbXRef,
    cornerRef,
    setHovering(value: boolean) {
      hovering = value;
    },
    setHasMeasuredScrollbar(value: boolean) {
      untrack(() => {
        hasMeasuredScrollbar = value;
      });
    },
    setCornerSize(width: number, height: number) {
      cornerWidth = width;
      cornerHeight = height;
    },
    setThumbSize(width: number, height: number) {
      thumbWidth = width;
      thumbHeight = height;
    },
    setHiddenState(next: ScrollAreaHiddenState) {
      hiddenX = next.x;
      hiddenY = next.y;
      hiddenCorner = next.corner;
    },
    setOverflowEdges(next: ScrollAreaOverflowEdges) {
      overflowXStart = next.xStart;
      overflowXEnd = next.xEnd;
      overflowYStart = next.yStart;
      overflowYEnd = next.yEnd;
    },
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handleScroll,
    disableViewportSnap,
  });

  const renderProps = $derived([
    {
      role: 'presentation',
      onpointerenter: handlePointerEnterOrMove,
      onpointermove: handlePointerEnterOrMove,
      onpointerdown: handleTouchModalityChange,
      onpointerleave() {
        hovering = false;
      },
      style: {
        position: 'relative',
        '--scroll-area-corner-width': `${cornerWidth}px`,
        '--scroll-area-corner-height': `${cornerHeight}px`,
      },
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={scrollAreaOverflowStateMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={rootAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
