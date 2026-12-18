<script module lang="ts">
  import { clamp } from '../../utils/clamp.js';
  import { platform } from '../../utils/platform/index.js';
  import {
    DISABLE_SCROLLBAR_CLASS,
    MIN_THUMB_SIZE,
    SCROLL_AREA_STYLE_TEXT,
  } from '../constants.js';
  import { getOffset } from '../utils/getOffset.js';
  import { normalizeScrollOffset } from '../utils/scrollEdges.js';
  import type { ScrollAreaHiddenState } from '../ScrollAreaContext.svelte.js';

  const OVERFLOW_EDGE_VARS = [
    '--scroll-area-overflow-x-start',
    '--scroll-area-overflow-x-end',
    '--scroll-area-overflow-y-start',
    '--scroll-area-overflow-y-end',
  ];

  // Module-level flag to ensure we only register the CSS properties once,
  // regardless of how many Scroll Area components are mounted.
  let scrollAreaOverflowVarsRegistered = false;

  /**
   * Registers the overflow CSS custom properties with `inherits: false` to prevent
   * style recalculations from propagating through the entire subtree on scroll.
   */
  function removeCSSVariableInheritance(): void {
    if (
      scrollAreaOverflowVarsRegistered ||
      // With `inherits: false`, an element that opts in with `inherit` can keep a stale value in
      // WebKit when the viewport's value changes. `<ScrollArea.Content>` stops the inheritance
      // through a stylesheet rule instead.
      // See https://bugs.webkit.org/show_bug.cgi?id=325900
      platform.engine.webkit
    ) {
      return;
    }

    if (typeof CSS !== 'undefined' && 'registerProperty' in CSS) {
      for (const name of OVERFLOW_EDGE_VARS) {
        try {
          CSS.registerProperty({
            name,
            syntax: '<length>',
            inherits: false,
            initialValue: '0px',
          });
        } catch {
          // Ignore already-registered property
        }
      }
    }

    scrollAreaOverflowVarsRegistered = true;
  }

  function getHiddenState(viewport: HTMLElement): ScrollAreaHiddenState {
    const y = viewport.clientHeight >= viewport.scrollHeight;
    const x = viewport.clientWidth >= viewport.scrollWidth;
    return {
      y,
      x,
      corner: y || x,
    };
  }

  function getViewportMetrics(viewportEl: HTMLElement): number[] {
    return [
      viewportEl.clientHeight,
      viewportEl.scrollHeight,
      viewportEl.clientWidth,
      viewportEl.scrollWidth,
    ];
  }

  /**
   * Sizes and positions the thumb of one axis. Returns the thumb size followed by the scroll
   * distances from the start and end edges, which are 0 while the axis is hidden.
   */
  function computeAxis(
    scroll: number,
    viewportSize: number,
    contentSize: number,
    scrollbarEl: HTMLElement | null,
    thumbEl: HTMLElement | null,
    vertical: boolean,
    rtl: boolean,
    hidden: boolean,
    cornerOffset: number,
  ): [thumbSize: number, scrollFromStart: number, scrollFromEnd: number] {
    const axis = vertical ? 'y' : 'x';
    const trackSize = (vertical ? scrollbarEl?.offsetHeight : scrollbarEl?.offsetWidth) || 0;
    const ratio = viewportSize / contentSize;
    const maxScroll = Math.max(0, contentSize - viewportSize);
    // RTL scrolls from 0 down to `-maxScroll`; measure from the inline start edge so the math is
    // direction-agnostic, then flip the resulting thumb offset back below.
    const scrollFromStart = rtl ? -scroll : scroll;
    // `normalizeScrollOffset` clamps internally.
    const fromStart = hidden ? 0 : normalizeScrollOffset(scrollFromStart, maxScroll);
    const fromEnd = hidden ? 0 : maxScroll - fromStart;

    const scrollbarOffset = getOffset(scrollbarEl, 'padding', axis);
    const thumbOffset = getOffset(thumbEl, 'margin', axis);
    const idealSize = (hidden ? 0 : viewportSize) - scrollbarOffset - thumbOffset;
    const maxSize = scrollbarEl ? Math.min(trackSize - cornerOffset, idealSize) : idealSize;
    const size = Math.max(MIN_THUMB_SIZE, maxSize * ratio);

    if (scrollbarEl && thumbEl) {
      const maxThumbOffset = trackSize - size - scrollbarOffset - thumbOffset;
      // On overscroll (Safari rubber-band only) the thumb shrinks against the pinned edge, damped
      // by `content / (content + overscroll)` to match native feedback.
      const clamped = clamp(scrollFromStart, 0, maxScroll);
      const overscroll = scrollFromStart - clamped;
      const shrunkSize = Math.max(
        MIN_THUMB_SIZE,
        (size * contentSize) / (contentSize + Math.abs(overscroll)),
      );

      // The size flows through the thumb-size variable; passing an empty string removes the
      // override, restoring the resting `var(...)` size.
      thumbEl.style.setProperty(
        vertical ? '--scroll-area-thumb-height' : '--scroll-area-thumb-width',
        overscroll ? `${shrunkSize}px` : '',
      );

      // Slide proportionally; at the end edge push down by the shrink so the thumb stays pinned to
      // it, while a start overscroll pins to offset 0.
      const offset =
        (maxScroll ? (clamped / maxScroll) * maxThumbOffset : 0) +
        (overscroll > 0 ? size - shrunkSize : 0);
      const translate = rtl ? -offset : offset;
      thumbEl.style.transform = vertical
        ? `translate3d(0,${translate}px,0)`
        : `translate3d(${translate}px,0,0)`;
    }

    return [size, fromStart, fromEnd];
  }
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { useCSPContext } from '../../internals/csp-context/index.js';
  import { useDirection } from '../../direction-provider/index.js';
  import { NOOP } from '../../utils/empty.js';
  import { getFiniteAnimations } from '../../utils/getFiniteAnimations.js';
  import { ownerDocument } from '../../utils/owner.js';
  import { Timeout } from '../../utils/timeout.svelte.js';
  import {
    scrollAreaOverflowStateMapping,
    setScrollAreaViewportContext,
    useScrollAreaRootContext,
  } from '../ScrollAreaContext.svelte.js';
  import type { ScrollAreaViewportProps } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ScrollAreaViewportProps = $props();

  const area = useScrollAreaRootContext();
  const direction = useDirection();
  const csp = useCSPContext();

  let programmaticScroll = true;
  let lastMeasuredViewportMetrics: number[] = [];

  const scrollEndTimeout = Timeout.create();
  const waitForAnimationsTimeout = Timeout.create();

  // Registering a property restyles the whole document. Doing it in `$effect.pre` before layout
  // `$effect`s run lets that restyle share the commit's first style recalculation instead of
  // repeating it.
  $effect.pre(() => {
    removeCSSVariableInheritance();
  });

  $effect(() => () => {
    scrollEndTimeout.clear();
    waitForAnimationsTimeout.clear();
  });

  function computeThumbPosition(): void {
    const viewportEl = area.viewportRef.current;
    if (!viewportEl) {
      return;
    }

    if (lastMeasuredViewportMetrics.length === 0) {
      if (typeof viewportEl.checkVisibility === 'function' && !viewportEl.checkVisibility()) {
        return;
      }
      area.setHasMeasuredScrollbar(true);
    }

    const metrics = getViewportMetrics(viewportEl);
    const [viewportHeight, contentHeight, viewportWidth, contentWidth] = metrics;
    lastMeasuredViewportMetrics = metrics;

    if (contentHeight === 0 || contentWidth === 0) {
      return;
    }

    const dir = untrack(() => direction.current);
    const threshold = untrack(() => area.overflowEdgeThreshold);
    const currentCornerWidth = untrack(() => area.cornerWidth);
    const currentCornerHeight = untrack(() => area.cornerHeight);

    const scrollbarYEl = area.scrollbarYRef.current;
    const scrollbarXEl = area.scrollbarXRef.current;
    const nextHiddenState = getHiddenState(viewportEl);

    // Both stay 0 when either scrollbar is hidden.
    let nextCornerWidth = 0;
    let nextCornerHeight = 0;
    if (!nextHiddenState.corner) {
      nextCornerWidth = scrollbarYEl?.offsetWidth || 0;
      nextCornerHeight = scrollbarXEl?.offsetHeight || 0;
    }

    // Only subtract corner size from scrollbar dimensions if the corner hasn't been sized yet.
    // Once sized, the layout will already account for it.
    const cornerNotYetSized = currentCornerWidth === 0 && currentCornerHeight === 0;

    // Read both offsets before the first call writes its thumb styles; reading one afterwards
    // would force a style recalculation on every scroll event.
    const { scrollTop, scrollLeft } = viewportEl;

    const [thumbHeight, scrollTopFromStart, scrollTopFromEnd] = computeAxis(
      scrollTop,
      viewportHeight,
      contentHeight,
      scrollbarYEl,
      area.thumbYRef.current,
      true,
      false,
      nextHiddenState.y,
      cornerNotYetSized ? nextCornerHeight : 0,
    );
    const [thumbWidth, scrollLeftFromStart, scrollLeftFromEnd] = computeAxis(
      scrollLeft,
      viewportWidth,
      contentWidth,
      scrollbarXEl,
      area.thumbXRef.current,
      false,
      dir === 'rtl',
      nextHiddenState.x,
      cornerNotYetSized ? nextCornerWidth : 0,
    );

    area.setThumbSize(thumbWidth, thumbHeight);

    const overflowMetricsPx = [
      scrollLeftFromStart,
      scrollLeftFromEnd,
      scrollTopFromStart,
      scrollTopFromEnd,
    ];

    OVERFLOW_EDGE_VARS.forEach((cssVar, index) => {
      viewportEl.style.setProperty(cssVar, `${overflowMetricsPx[index]}px`);
    });

    if (area.cornerRef.current) {
      area.setCornerSize(nextCornerWidth, nextCornerHeight);
    }

    area.setHiddenState(nextHiddenState);

    area.setOverflowEdges({
      xStart: !nextHiddenState.x && scrollLeftFromStart > threshold.xStart,
      xEnd: !nextHiddenState.x && scrollLeftFromEnd > threshold.xEnd,
      yStart: !nextHiddenState.y && scrollTopFromStart > threshold.yStart,
      yEnd: !nextHiddenState.y && scrollTopFromEnd > threshold.yEnd,
    });
  }

  setScrollAreaViewportContext({
    computeThumbPosition,
  });

  function ensureDisableScrollbarStyle(node: HTMLElement): void {
    if (csp.disableStyleElements) return;
    const rootNode = node.getRootNode();
    const target: ShadowRoot | HTMLHeadElement | null =
      typeof ShadowRoot !== 'undefined' && rootNode instanceof ShadowRoot
        ? rootNode
        : ownerDocument(node).head;
    if (!target || target.querySelector('style[data-base-ui-disable-scrollbar]')) {
      return;
    }
    const doc = ownerDocument(node);
    const styleEl = doc.createElement('style');
    styleEl.setAttribute('data-base-ui-disable-scrollbar', '');
    if (csp.nonce) {
      styleEl.nonce = csp.nonce;
    }
    styleEl.textContent = SCROLL_AREA_STYLE_TEXT;
    target.appendChild(styleEl);
  }

  $effect(() => {
    void area.hiddenX;
    void area.hiddenY;
    void area.cornerHidden;
    void direction.current;
    void area.overflowEdgeThreshold.xStart;
    void area.overflowEdgeThreshold.xEnd;
    void area.overflowEdgeThreshold.yStart;
    void area.overflowEdgeThreshold.yEnd;
    queueMicrotask(computeThumbPosition);
  });

  const viewportAttachment: Attachment<HTMLElement> = (node) => {
    ensureDisableScrollbarStyle(node);
    area.viewportRef.current = node;

    try {
      if (node.matches(':hover')) {
        area.setHovering(true);
      }
    } catch {
      // Ignore invalid selector in non-browser environments
    }

    let resizeObserver: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      let hasInitialized = false;
      resizeObserver = new ResizeObserver(() => {
        // Avoid duplicate mount-time recompute when observer data matches what the mount
        // scheduling pass already measured. If dimensions changed before the first observer
        // delivery, keep the recompute so overflow transitions stay in sync.
        if (
          hasInitialized ||
          getViewportMetrics(node).join() !== lastMeasuredViewportMetrics.join()
        ) {
          computeThumbPosition();
        }
        hasInitialized = true;
      });
      resizeObserver.observe(node);

      waitForAnimationsTimeout.start(0, () => {
        if (typeof node.getAnimations !== 'function') {
          return;
        }
        const animations = getFiniteAnimations(node, { subtree: true });
        if (animations.length === 0) {
          return;
        }

        Promise.allSettled(animations.map((animation) => animation.finished.then(NOOP)))
          .then(computeThumbPosition)
          .catch(() => {});
      });
    }

    return () => {
      resizeObserver?.disconnect();
      waitForAnimationsTimeout.clear();
      scrollEndTimeout.clear();
      if (area.viewportRef.current === node) {
        area.viewportRef.current = null;
      }
    };
  };

  function handleUserInteraction(): void {
    programmaticScroll = false;
  }

  function handleScrollEvent(): void {
    const vp = area.viewportRef.current;
    if (!vp) {
      return;
    }

    computeThumbPosition();

    if (area.touchModality || !programmaticScroll) {
      area.handleScroll(vp);
    }

    scrollEndTimeout.start(100, () => {
      programmaticScroll = true;
    });
  }

  const renderProps = $derived([
    {
      'data-id': `${area.rootId}-viewport`,
      tabindex: area.hiddenX && area.hiddenY ? -1 : 0,
      class: DISABLE_SCROLLBAR_CLASS,
      onscroll: handleScrollEvent,
      onwheel: handleUserInteraction,
      onpointermove: handleUserInteraction,
      onpointerenter: handleUserInteraction,
      onkeydown: handleUserInteraction,
      style: {
        overflow: 'scroll',
      },
    },
    restProps,
  ]);
</script>

<svelte:head>
  {#if !csp.disableStyleElements}
    {@html `<style${csp.nonce ? ` nonce="${csp.nonce.replace(/"/g, '&quot;')}"` : ''} data-base-ui-disable-scrollbar>${SCROLL_AREA_STYLE_TEXT}</style>`}
  {/if}
</svelte:head>

<Render
  defaultTagName="div"
  {render}
  state={area.state}
  stateAttributesMapping={scrollAreaOverflowStateMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={viewportAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
