<script lang="ts">
  import { untrack } from 'svelte';
  import { Render } from '../../use-render/index.js';
  import { Timeout } from '../../utils/timeout.svelte.js';
  import { useDirection } from '../../direction-provider/index.js';
  import {
    scrollAreaOverflowStateMapping,
    setScrollAreaRootContext,
  } from '../ScrollAreaContext.svelte.js';
  import type { ScrollAreaRootProps, ScrollAreaRootState } from '../types.js';

  const SCROLL_TIMEOUT_MS = 1000;
  const MIN_THUMB_SIZE = 18;

  let {
    overflowEdgeThreshold = 0,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: ScrollAreaRootProps = $props();

  const direction = useDirection();

  let viewportElement = $state.raw<HTMLElement | null>(null);
  let scrollbarXEl = $state.raw<HTMLElement | null>(null);
  let scrollbarYEl = $state.raw<HTMLElement | null>(null);
  let thumbXEl = $state.raw<HTMLElement | null>(null);
  let thumbYEl = $state.raw<HTMLElement | null>(null);

  let hovering = $state(false);
  let scrollingX = $state(false);
  let scrollingY = $state(false);

  let hasOverflowX = $state(false);
  let hasOverflowY = $state(false);
  let overflowXStart = $state(false);
  let overflowXEnd = $state(false);
  let overflowYStart = $state(false);
  let overflowYEnd = $state(false);

  let thumbWidth = $state(0);
  let thumbHeight = $state(0);
  let thumbOffsetX = $state(0);
  let thumbOffsetY = $state(0);
  let cornerWidth = $state(0);
  let cornerHeight = $state(0);

  let prevScrollLeft = 0;
  let prevScrollTop = 0;

  const scrollXTimeout = Timeout.create();
  const scrollYTimeout = Timeout.create();

  $effect(() => () => {
    scrollXTimeout.clear();
    scrollYTimeout.clear();
  });

  const thresholds = $derived.by(() => {
    if (typeof overflowEdgeThreshold === 'number') {
      const t = Math.max(0, overflowEdgeThreshold);
      return { xStart: t, xEnd: t, yStart: t, yEnd: t };
    }
    return {
      xStart: Math.max(0, overflowEdgeThreshold.xStart ?? 0),
      xEnd: Math.max(0, overflowEdgeThreshold.xEnd ?? 0),
      yStart: Math.max(0, overflowEdgeThreshold.yStart ?? 0),
      yEnd: Math.max(0, overflowEdgeThreshold.yEnd ?? 0),
    };
  });

  function computeThumbPosition(): void {
    const vp = viewportElement;
    if (!vp) return;

    const scrollWidth = vp.scrollWidth;
    const clientWidth = vp.clientWidth;
    const scrollHeight = vp.scrollHeight;
    const clientHeight = vp.clientHeight;

    const maxScrollX = Math.max(0, scrollWidth - clientWidth);
    const maxScrollY = Math.max(0, scrollHeight - clientHeight);

    hasOverflowX = maxScrollX > 1;
    hasOverflowY = maxScrollY > 1;

    const isRtl = direction.current === 'rtl';
    const rawScrollLeft = vp.scrollLeft;
    const normalizedScrollLeft = isRtl ? Math.abs(rawScrollLeft) : rawScrollLeft;
    const scrollTop = vp.scrollTop;

    const distXStart = Math.max(0, normalizedScrollLeft);
    const distXEnd = Math.max(0, maxScrollX - distXStart);
    const distYStart = Math.max(0, scrollTop);
    const distYEnd = Math.max(0, maxScrollY - distYStart);

    overflowXStart = hasOverflowX && distXStart > thresholds.xStart;
    overflowXEnd = hasOverflowX && distXEnd > thresholds.xEnd;
    overflowYStart = hasOverflowY && distYStart > thresholds.yStart;
    overflowYEnd = hasOverflowY && distYEnd > thresholds.yEnd;

    vp.style.setProperty('--scroll-area-overflow-x-start', `${distXStart}px`);
    vp.style.setProperty('--scroll-area-overflow-x-end', `${distXEnd}px`);
    vp.style.setProperty('--scroll-area-overflow-y-start', `${distYStart}px`);
    vp.style.setProperty('--scroll-area-overflow-y-end', `${distYEnd}px`);

    if (scrollbarYEl && scrollHeight > 0) {
      const trackH = scrollbarYEl.clientHeight || clientHeight;
      const ratioY = clientHeight / scrollHeight;
      const nextThumbH = Math.max(MIN_THUMB_SIZE, Math.min(trackH, trackH * ratioY));
      thumbHeight = nextThumbH;
      thumbOffsetY = maxScrollY > 0 ? (distYStart / maxScrollY) * (trackH - nextThumbH) : 0;
      if (thumbYEl) {
        thumbYEl.style.transform = `translate3d(0, ${thumbOffsetY}px, 0)`;
      }
      cornerWidth = scrollbarYEl.offsetWidth;
    } else {
      thumbHeight = 0;
      thumbOffsetY = 0;
      cornerWidth = 0;
    }

    if (scrollbarXEl && scrollWidth > 0) {
      const trackW = scrollbarXEl.clientWidth || clientWidth;
      const ratioX = clientWidth / scrollWidth;
      const nextThumbW = Math.max(MIN_THUMB_SIZE, Math.min(trackW, trackW * ratioX));
      thumbWidth = nextThumbW;
      const rawOffsetX = maxScrollX > 0 ? (distXStart / maxScrollX) * (trackW - nextThumbW) : 0;
      thumbOffsetX = isRtl ? -rawOffsetX : rawOffsetX;
      if (thumbXEl) {
        thumbXEl.style.transform = `translate3d(${thumbOffsetX}px, 0, 0)`;
      }
      cornerHeight = scrollbarXEl.offsetHeight;
    } else {
      thumbWidth = 0;
      thumbOffsetX = 0;
      cornerHeight = 0;
    }
  }

  function handleScroll(): void {
    const vp = viewportElement;
    if (!vp) return;

    if (vp.scrollLeft !== prevScrollLeft) {
      prevScrollLeft = vp.scrollLeft;
      scrollingX = true;
      scrollXTimeout.start(SCROLL_TIMEOUT_MS, () => {
        scrollingX = false;
      });
    }
    if (vp.scrollTop !== prevScrollTop) {
      prevScrollTop = vp.scrollTop;
      scrollingY = true;
      scrollYTimeout.start(SCROLL_TIMEOUT_MS, () => {
        scrollingY = false;
      });
    }

    computeThumbPosition();
  }

  // Recompute whenever viewport or scrollbars attach/resize
  $effect(() => {
    const vp = viewportElement;
    void scrollbarXEl;
    void scrollbarYEl;
    if (!vp) return undefined;

    computeThumbPosition();

    const cleanups: Array<() => void> = [];
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => computeThumbPosition());
      ro.observe(vp);
      if (vp.firstElementChild) {
        ro.observe(vp.firstElementChild);
      }
      cleanups.push(() => ro.disconnect());
    }
    if (typeof MutationObserver !== 'undefined') {
      const mo = new MutationObserver(() => computeThumbPosition());
      mo.observe(vp, { childList: true, subtree: true });
      cleanups.push(() => mo.disconnect());
    }
    return () => {
      for (const fn of cleanups) fn();
    };
  });

  const cornerHidden = $derived(!(hasOverflowX && hasOverflowY));

  const componentState = $derived<ScrollAreaRootState>({
    hasOverflowX,
    hasOverflowY,
    overflowXStart,
    overflowXEnd,
    overflowYStart,
    overflowYEnd,
    cornerHidden,
  });

  setScrollAreaRootContext({
    get viewportElement() {
      return viewportElement;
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
    get hasOverflowX() {
      return hasOverflowX;
    },
    get hasOverflowY() {
      return hasOverflowY;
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
    get cornerHidden() {
      return cornerHidden;
    },
    get thumbWidth() {
      return thumbWidth;
    },
    get thumbHeight() {
      return thumbHeight;
    },
    get thumbOffsetX() {
      return thumbOffsetX;
    },
    get thumbOffsetY() {
      return thumbOffsetY;
    },
    get cornerWidth() {
      return cornerWidth;
    },
    get cornerHeight() {
      return cornerHeight;
    },
    get state() {
      return componentState;
    },
    setViewportElement(el) {
      untrack(() => {
        viewportElement = el;
      });
    },
    setScrollbarElement(orientation, el) {
      untrack(() => {
        if (orientation === 'horizontal') scrollbarXEl = el;
        else scrollbarYEl = el;
      });
    },
    setThumbElement(orientation, el) {
      untrack(() => {
        if (orientation === 'horizontal') thumbXEl = el;
        else thumbYEl = el;
      });
    },
    computeThumbPosition,
    handleScroll,
  });

  const renderProps = $derived([
    {
      role: 'presentation',
      onpointerenter() {
        hovering = true;
      },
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
  props={renderProps}
>
  {@render children?.()}
</Render>
