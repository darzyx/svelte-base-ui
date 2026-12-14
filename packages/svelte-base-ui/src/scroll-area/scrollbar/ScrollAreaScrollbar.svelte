<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { addEventListener } from '../../utils/addEventListener.js';
  import { contains, getTarget } from '../../utils/shadowDom.js';
  import { useDirection } from '../../direction-provider/index.js';
  import { getOffset } from '../utils/getOffset.js';
  import {
    scrollAreaOverflowStateMapping,
    setScrollAreaScrollbarContext,
    useScrollAreaRootContext,
  } from '../ScrollAreaContext.svelte.js';
  import type { ScrollAreaScrollbarProps, ScrollAreaScrollbarState } from '../types.js';

  let {
    orientation = 'vertical',
    keepMounted = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ScrollAreaScrollbarProps = $props();

  const area = useScrollAreaRootContext();
  const direction = useDirection();

  setScrollAreaScrollbarContext({
    get orientation() {
      return orientation;
    },
  });

  const vertical = $derived(orientation === 'vertical');
  const hideTrackUntilMeasured = $derived(!area.hasMeasuredScrollbar && !keepMounted);
  const isHidden = $derived(vertical ? area.hiddenY : area.hiddenX);
  const shouldRender = $derived(keepMounted || !isHidden);

  const barAttachment: Attachment<HTMLElement> = (node) => {
    const orient = untrack(() => orientation);
    const refObj = orient === 'vertical' ? area.scrollbarYRef : area.scrollbarXRef;
    refObj.current = node;

    function handleWheel(event: WheelEvent): void {
      const viewportEl = area.viewportRef.current;
      if (!viewportEl || event.ctrlKey) {
        return;
      }

      const isVertical = untrack(() => orientation === 'vertical');
      const horizontal = !isVertical;
      const scrollProperty = horizontal ? 'scrollLeft' : 'scrollTop';
      const delta = horizontal ? event.deltaX : event.deltaY;
      if (delta === 0) {
        return;
      }

      const maxScroll = horizontal
        ? viewportEl.scrollWidth - viewportEl.clientWidth
        : viewportEl.scrollHeight - viewportEl.clientHeight;
      const dir = untrack(() => direction.current);
      const minScroll = horizontal && dir === 'rtl' ? -maxScroll : 0;
      const maxScrollValue = horizontal && dir === 'rtl' ? 0 : maxScroll;
      const scrollValue = viewportEl[scrollProperty];

      if ((scrollValue <= minScroll && delta < 0) || (scrollValue >= maxScrollValue && delta > 0)) {
        return;
      }

      event.preventDefault();

      viewportEl[scrollProperty] = Math.min(
        maxScrollValue,
        Math.max(minScroll, scrollValue + delta),
      );

      area.handleScroll({ x: viewportEl.scrollLeft, y: viewportEl.scrollTop });
    }

    const removeWheelListener = addEventListener(node, 'wheel', handleWheel, { passive: false });

    return () => {
      removeWheelListener();
      if (refObj.current === node) {
        refObj.current = null;
      }
    };
  };

  function onpointerdown(event: PointerEvent): void {
    if (event.button !== 0) {
      return;
    }

    const target = getTarget(event) as Element | null;
    const thumbEl = vertical ? area.thumbYRef.current : area.thumbXRef.current;

    if (thumbEl && contains(thumbEl, target)) {
      return;
    }

    const viewportEl = area.viewportRef.current;
    if (!viewportEl) {
      return;
    }

    const scrollbarEl = vertical ? area.scrollbarYRef.current : area.scrollbarXRef.current;
    if (!thumbEl || !scrollbarEl) {
      return;
    }

    const axis = vertical ? 'y' : 'x';
    const thumbOffset = getOffset(thumbEl, 'margin', axis);
    const scrollbarOffset = getOffset(scrollbarEl, 'padding', axis);
    const thumbSizePx = vertical ? thumbEl.offsetHeight : thumbEl.offsetWidth;
    const trackRect = scrollbarEl.getBoundingClientRect();
    const clickPosition = vertical
      ? event.clientY - trackRect.top - thumbSizePx / 2 - scrollbarOffset + thumbOffset / 2
      : event.clientX - trackRect.left - thumbSizePx / 2 - scrollbarOffset + thumbOffset / 2;

    const scrollableSize = vertical ? viewportEl.scrollHeight : viewportEl.scrollWidth;
    const viewportSize = vertical ? viewportEl.clientHeight : viewportEl.clientWidth;
    const trackSize = vertical ? scrollbarEl.offsetHeight : scrollbarEl.offsetWidth;

    const maxThumbOffset = trackSize - thumbSizePx - scrollbarOffset - thumbOffset;
    if (maxThumbOffset <= 0) {
      return;
    }

    const scrollRatio = clickPosition / maxThumbOffset;
    const maxScrollDistance = scrollableSize - viewportSize;

    area.disableViewportSnap();

    if (vertical) {
      viewportEl.scrollTop = scrollRatio * maxScrollDistance;
    } else if (direction.current === 'rtl') {
      viewportEl.scrollLeft = -(1 - scrollRatio) * maxScrollDistance;
    } else {
      viewportEl.scrollLeft = scrollRatio * maxScrollDistance;
    }

    area.handleScroll({ x: viewportEl.scrollLeft, y: viewportEl.scrollTop });

    area.handlePointerDown(event);
  }

  function onmousedown(event: MouseEvent): void {
    event.preventDefault();
  }

  const componentState = $derived<ScrollAreaScrollbarState>({
    ...area.state,
    hovering: area.hovering,
    scrolling: vertical ? area.scrollingY : area.scrollingX,
    orientation,
  });

  const renderProps = $derived([
    {
      'data-id': `${area.rootId}-scrollbar`,
      'aria-hidden': true,
      onpointerdown,
      onmousedown,
      onpointerup: area.handlePointerUp,
      onpointercancel: area.handlePointerUp,
      style: {
        position: 'absolute',
        touchAction: 'none',
        WebkitUserSelect: 'none',
        userSelect: 'none',
        visibility: hideTrackUntilMeasured ? 'hidden' : undefined,
        ...(vertical
          ? {
              top: 0,
              bottom: 'var(--scroll-area-corner-height)',
              insetInlineEnd: 0,
              '--scroll-area-thumb-height': `${area.thumbHeight}px`,
            }
          : {
              insetInlineStart: 0,
              insetInlineEnd: 'var(--scroll-area-corner-width)',
              bottom: 0,
              '--scroll-area-thumb-width': `${area.thumbWidth}px`,
            }),
      },
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
  enabled={shouldRender}
  {render}
  state={componentState}
  stateAttributesMapping={scrollAreaOverflowStateMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={barAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
