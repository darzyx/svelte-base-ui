<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { addEventListener } from '../../utils/addEventListener.js';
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
  let startY = 0;
  let startX = 0;
  let startScrollTop = 0;
  let startScrollLeft = 0;
  let currentOrientation: 'vertical' | 'horizontal' = 'vertical';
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

  function handleScroll(nextScrollPosition: ScrollAreaCoords): void {
    const offsetX = nextScrollPosition.x - scrollPosition.x;
    const offsetY = nextScrollPosition.y - scrollPosition.y;

    scrollPosition = nextScrollPosition;

    if (offsetY !== 0) {
      startScrolling(true);
    }

    if (offsetX !== 0) {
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

    if (activePointerId !== null) {
      const activeThumb = currentOrientation === 'vertical' ? thumbYRef.current : thumbXRef.current;
      if (activeThumb?.hasPointerCapture?.(activePointerId)) {
        return;
      }
    }

    activePointerId = event.pointerId;
    startY = event.clientY;
    startX = event.clientX;
    const targetEl = event.currentTarget as Element | null;
    const orientationAttr = targetEl?.getAttribute('data-orientation');
    currentOrientation = orientationAttr === 'horizontal' ? 'horizontal' : 'vertical';

    const viewportEl = viewportRef.current;
    if (viewportEl) {
      startScrollTop = viewportEl.scrollTop;
      startScrollLeft = viewportEl.scrollLeft;
      disableViewportSnap();
    }

    const thumb = currentOrientation === 'vertical' ? thumbYRef.current : thumbXRef.current;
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
    if (currentOrientation === 'vertical') {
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

    const thumb = currentOrientation === 'vertical' ? thumbYRef.current : thumbXRef.current;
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

    const viewportEl = viewportRef.current;
    if (!viewportEl) {
      return;
    }

    const vertical = currentOrientation === 'vertical';
    const thumbEl = vertical ? thumbYRef.current : thumbXRef.current;
    const scrollbarEl = vertical ? scrollbarYRef.current : scrollbarXRef.current;
    if (!thumbEl || !scrollbarEl) {
      return;
    }

    const axis = vertical ? 'y' : 'x';
    const scrollbarOffset = getOffset(scrollbarEl, 'padding', axis);
    const thumbOffset = getOffset(thumbEl, 'margin', axis);
    const thumbSizePx = vertical ? thumbEl.offsetHeight : thumbEl.offsetWidth;
    const trackSize = vertical ? scrollbarEl.offsetHeight : scrollbarEl.offsetWidth;
    const maxThumbOffset = trackSize - thumbSizePx - scrollbarOffset - thumbOffset;
    const delta = vertical ? event.clientY - startY : event.clientX - startX;
    const scrollRatio = maxThumbOffset <= 0 ? 0 : delta / maxThumbOffset;

    const scrollableSize = vertical ? viewportEl.scrollHeight : viewportEl.scrollWidth;
    const viewportSize = vertical ? viewportEl.clientHeight : viewportEl.clientWidth;
    const startScroll = vertical ? startScrollTop : startScrollLeft;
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
    const cleanups = [
      // Direct listeners avoid Svelte's composedPath()-based delegation so bubbling
      // pointerover/pointerout events (including mocked composedPath cases) match
      // upstream's synthetic pointerenter/pointerleave semantics.
      addEventListener(node, 'pointerover', handlePointerEnterOrMove),
      addEventListener(node, 'pointerout', (event: PointerEvent) => {
        if (!contains(node, event.relatedTarget as Element | null)) {
          hovering = false;
        }
      }),
    ];
    return () => {
      for (const cleanup of cleanups) cleanup();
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
