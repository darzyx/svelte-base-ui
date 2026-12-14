<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { useCSPContext } from '../../internals/csp-context/index.js';
  import { useDirection } from '../../direction-provider/index.js';
  import { clamp } from '../../utils/clamp.js';
  import { NOOP } from '../../utils/empty.js';
  import { getFiniteAnimations } from '../../utils/getFiniteAnimations.js';
  import { ownerDocument } from '../../utils/owner.js';
  import { platform } from '../../utils/platform/index.js';
  import { Timeout } from '../../utils/timeout.svelte.js';
  import { MIN_THUMB_SIZE } from '../constants.js';
  import { getOffset } from '../utils/getOffset.js';
  import { normalizeScrollOffset } from '../utils/scrollEdges.js';
  import {
    scrollAreaOverflowStateMapping,
    setScrollAreaViewportContext,
    useScrollAreaRootContext,
    type ScrollAreaHiddenState,
  } from '../ScrollAreaContext.svelte.js';
  import type { ScrollAreaViewportProps } from '../types.js';

  const DISABLE_SCROLLBAR_CLASS = 'base-ui-disable-scrollbar';
  const OVERFLOW_EDGE_VARS = [
    '--scroll-area-overflow-x-start',
    '--scroll-area-overflow-x-end',
    '--scroll-area-overflow-y-start',
    '--scroll-area-overflow-y-end',
  ];

  let overflowVarsRegistered = false;
  function removeCSSVariableInheritance(): void {
    if (overflowVarsRegistered || platform.engine.webkit) {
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
    overflowVarsRegistered = true;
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

  function applyOverscrollThumb(
    thumbEl: HTMLElement,
    sizeVar: string,
    scrollFromStart: number,
    maxScroll: number,
    content: number,
    size: number,
    maxThumbOffset: number,
  ): number {
    const clamped = clamp(scrollFromStart, 0, maxScroll);
    const overscroll = scrollFromStart - clamped;
    const nextSize = Math.max(MIN_THUMB_SIZE, (size * content) / (content + Math.abs(overscroll)));

    thumbEl.style.setProperty(sizeVar, overscroll ? `${nextSize}px` : '');

    const offset = maxScroll ? (clamped / maxScroll) * maxThumbOffset : 0;
    return offset + (overscroll > 0 ? size - nextSize : 0);
  }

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
  const lastMeasuredViewportMetrics: [number, number, number, number] = [NaN, NaN, NaN, NaN];

  const scrollEndTimeout = Timeout.create();
  const waitForAnimationsTimeout = Timeout.create();

  $effect(() => () => {
    scrollEndTimeout.clear();
    waitForAnimationsTimeout.clear();
  });

  function computeThumbPosition(): void {
    const viewportEl = area.viewportRef.current;
    const scrollbarYEl = area.scrollbarYRef.current;
    const scrollbarXEl = area.scrollbarXRef.current;
    const thumbYEl = area.thumbYRef.current;
    const thumbXEl = area.thumbXRef.current;
    const cornerEl = area.cornerRef.current;

    if (!viewportEl) {
      return;
    }

    const scrollableContentHeight = viewportEl.scrollHeight;
    const scrollableContentWidth = viewportEl.scrollWidth;
    const viewportHeight = viewportEl.clientHeight;
    const viewportWidth = viewportEl.clientWidth;
    const scrollTop = viewportEl.scrollTop;
    const scrollLeft = viewportEl.scrollLeft;
    const isFirstMeasurement = Number.isNaN(lastMeasuredViewportMetrics[0]);

    lastMeasuredViewportMetrics[0] = viewportHeight;
    lastMeasuredViewportMetrics[1] = scrollableContentHeight;
    lastMeasuredViewportMetrics[2] = viewportWidth;
    lastMeasuredViewportMetrics[3] = scrollableContentWidth;

    if (isFirstMeasurement) {
      area.setHasMeasuredScrollbar(true);
    }

    if (scrollableContentHeight === 0 || scrollableContentWidth === 0) {
      return;
    }

    const dir = untrack(() => direction.current);
    const threshold = untrack(() => area.overflowEdgeThreshold);
    const currentCornerWidth = untrack(() => area.cornerWidth);
    const currentCornerHeight = untrack(() => area.cornerHeight);

    const nextHiddenState = getHiddenState(viewportEl);
    const scrollbarYHidden = nextHiddenState.y;
    const scrollbarXHidden = nextHiddenState.x;
    const ratioX = viewportWidth / scrollableContentWidth;
    const ratioY = viewportHeight / scrollableContentHeight;
    const maxScrollLeft = Math.max(0, scrollableContentWidth - viewportWidth);
    const maxScrollTop = Math.max(0, scrollableContentHeight - viewportHeight);

    let scrollLeftFromStart = 0;
    let scrollLeftFromEnd = 0;
    if (!scrollbarXHidden) {
      scrollLeftFromStart = normalizeScrollOffset(
        dir === 'rtl' ? -scrollLeft : scrollLeft,
        maxScrollLeft,
      );
      scrollLeftFromEnd = maxScrollLeft - scrollLeftFromStart;
    }

    const scrollTopFromStart = scrollbarYHidden
      ? 0
      : normalizeScrollOffset(scrollTop, maxScrollTop);
    const scrollTopFromEnd = scrollbarYHidden ? 0 : maxScrollTop - scrollTopFromStart;
    const nextWidth = scrollbarXHidden ? 0 : viewportWidth;
    const nextHeight = scrollbarYHidden ? 0 : viewportHeight;

    let nextCornerWidth = 0;
    let nextCornerHeight = 0;
    if (!scrollbarXHidden && !scrollbarYHidden) {
      nextCornerWidth = scrollbarYEl?.offsetWidth || 0;
      nextCornerHeight = scrollbarXEl?.offsetHeight || 0;
    }

    const cornerNotYetSized = currentCornerWidth === 0 && currentCornerHeight === 0;
    const cornerWidthOffset = cornerNotYetSized ? nextCornerWidth : 0;
    const cornerHeightOffset = cornerNotYetSized ? nextCornerHeight : 0;

    const scrollbarXOffset = getOffset(scrollbarXEl, 'padding', 'x');
    const scrollbarYOffset = getOffset(scrollbarYEl, 'padding', 'y');
    const thumbXOffset = getOffset(thumbXEl, 'margin', 'x');
    const thumbYOffset = getOffset(thumbYEl, 'margin', 'y');

    const idealNextWidth = nextWidth - scrollbarXOffset - thumbXOffset;
    const idealNextHeight = nextHeight - scrollbarYOffset - thumbYOffset;

    const maxNextWidth = scrollbarXEl
      ? Math.min(scrollbarXEl.offsetWidth - cornerWidthOffset, idealNextWidth)
      : idealNextWidth;
    const maxNextHeight = scrollbarYEl
      ? Math.min(scrollbarYEl.offsetHeight - cornerHeightOffset, idealNextHeight)
      : idealNextHeight;

    const clampedNextWidth = Math.max(MIN_THUMB_SIZE, maxNextWidth * ratioX);
    const clampedNextHeight = Math.max(MIN_THUMB_SIZE, maxNextHeight * ratioY);

    area.setThumbSize(clampedNextWidth, clampedNextHeight);

    if (scrollbarYEl && thumbYEl) {
      const maxThumbOffsetY =
        scrollbarYEl.offsetHeight - clampedNextHeight - scrollbarYOffset - thumbYOffset;

      const thumbOffsetY = applyOverscrollThumb(
        thumbYEl,
        '--scroll-area-thumb-height',
        scrollTop,
        maxScrollTop,
        scrollableContentHeight,
        clampedNextHeight,
        maxThumbOffsetY,
      );
      thumbYEl.style.transform = `translate3d(0,${thumbOffsetY}px,0)`;
    }

    if (scrollbarXEl && thumbXEl) {
      const maxThumbOffsetX =
        scrollbarXEl.offsetWidth - clampedNextWidth - scrollbarXOffset - thumbXOffset;
      const scrollFromStart = dir === 'rtl' ? -scrollLeft : scrollLeft;

      const offsetX = applyOverscrollThumb(
        thumbXEl,
        '--scroll-area-thumb-width',
        scrollFromStart,
        maxScrollLeft,
        scrollableContentWidth,
        clampedNextWidth,
        maxThumbOffsetX,
      );
      thumbXEl.style.transform = `translate3d(${dir === 'rtl' ? -offsetX : offsetX}px,0,0)`;
    }

    const overflowMetricsPx = [
      scrollLeftFromStart,
      scrollLeftFromEnd,
      scrollTopFromStart,
      scrollTopFromEnd,
    ];

    OVERFLOW_EDGE_VARS.forEach((cssVar, index) => {
      viewportEl.style.setProperty(cssVar, `${overflowMetricsPx[index]}px`);
    });

    if (cornerEl) {
      area.setCornerSize(nextCornerWidth, nextCornerHeight);
    }

    area.setHiddenState(nextHiddenState);

    area.setOverflowEdges({
      xStart: !scrollbarXHidden && scrollLeftFromStart > threshold.xStart,
      xEnd: !scrollbarXHidden && scrollLeftFromEnd > threshold.xEnd,
      yStart: !scrollbarYHidden && scrollTopFromStart > threshold.yStart,
      yEnd: !scrollbarYHidden && scrollTopFromEnd > threshold.yEnd,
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
    styleEl.textContent = `.${DISABLE_SCROLLBAR_CLASS}{scrollbar-width:none}.${DISABLE_SCROLLBAR_CLASS}::-webkit-scrollbar{display:none}`;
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
    removeCSSVariableInheritance();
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
        if (!hasInitialized) {
          hasInitialized = true;
          if (
            lastMeasuredViewportMetrics[0] === node.clientHeight &&
            lastMeasuredViewportMetrics[1] === node.scrollHeight &&
            lastMeasuredViewportMetrics[2] === node.clientWidth &&
            lastMeasuredViewportMetrics[3] === node.scrollWidth
          ) {
            return;
          }
        }

        computeThumbPosition();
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
      area.handleScroll({
        x: vp.scrollLeft,
        y: vp.scrollTop,
      });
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
    {@html `<style${csp.nonce ? ` nonce="${csp.nonce.replace(/"/g, '&quot;')}"` : ''} data-base-ui-disable-scrollbar>.${DISABLE_SCROLLBAR_CLASS}{scrollbar-width:none}.${DISABLE_SCROLLBAR_CLASS}::-webkit-scrollbar{display:none}</style>`}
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
