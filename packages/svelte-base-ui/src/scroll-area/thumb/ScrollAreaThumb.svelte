<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import {
    useScrollAreaRootContext,
    useScrollAreaScrollbarContext,
  } from '../ScrollAreaContext.svelte.js';
  import type { ScrollAreaThumbProps, ScrollAreaThumbState } from '../types.js';

  const thumbMapping: StateAttributesMapping<ScrollAreaThumbState> = {
    orientation(value) {
      return { 'data-orientation': value };
    },
  };

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ScrollAreaThumbProps = $props();

  const area = useScrollAreaRootContext();
  const bar = useScrollAreaScrollbarContext();

  let thumbEl = $state.raw<HTMLElement | null>(null);
  let activePointerId: number | null = null;
  let startCoord = 0;
  let startScroll = 0;

  const thumbAttachment: Attachment<HTMLElement> = (node) => {
    const orient = untrack(() => bar.orientation);
    untrack(() => {
      thumbEl = node;
      area.setThumbElement(orient, node);
    });
    return () => {
      untrack(() => {
        if (thumbEl === node) thumbEl = null;
        area.setThumbElement(orient, null);
      });
    };
  };

  function onpointerdown(event: PointerEvent): void {
    const vp = area.viewportElement;
    if (!vp || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();

    activePointerId = event.pointerId;
    startCoord = bar.orientation === 'vertical' ? event.clientY : event.clientX;
    startScroll = bar.orientation === 'vertical' ? vp.scrollTop : vp.scrollLeft;

    if (thumbEl && typeof thumbEl.setPointerCapture === 'function') {
      try {
        thumbEl.setPointerCapture(event.pointerId);
      } catch {
        // Ignore
      }
    }
  }

  function onpointermove(event: PointerEvent): void {
    if (activePointerId !== event.pointerId) return;
    const vp = area.viewportElement;
    if (!vp) return;

    const delta =
      (bar.orientation === 'vertical' ? event.clientY : event.clientX) - startCoord;

    if (bar.orientation === 'vertical') {
      const trackSize = Math.max(1, (thumbEl?.parentElement?.clientHeight ?? vp.clientHeight) - area.thumbHeight);
      const maxScroll = Math.max(0, vp.scrollHeight - vp.clientHeight);
      vp.scrollTop = startScroll + (delta / trackSize) * maxScroll;
    } else {
      const trackSize = Math.max(1, (thumbEl?.parentElement?.clientWidth ?? vp.clientWidth) - area.thumbWidth);
      const maxScroll = Math.max(0, vp.scrollWidth - vp.clientWidth);
      vp.scrollLeft = startScroll + (delta / trackSize) * maxScroll;
    }
    area.handleScroll();
  }

  function onpointerup(event: PointerEvent): void {
    if (activePointerId !== event.pointerId) return;
    activePointerId = null;
    if (thumbEl && typeof thumbEl.releasePointerCapture === 'function') {
      try {
        if (thumbEl.hasPointerCapture?.(event.pointerId)) {
          thumbEl.releasePointerCapture(event.pointerId);
        }
      } catch {
        // Ignore
      }
    }
  }

  const componentState = $derived<ScrollAreaThumbState>({
    orientation: bar.orientation,
  });

  const renderProps = $derived([
    {
      role: 'presentation',
      onpointerdown,
      onpointermove,
      onpointerup,
      onpointercancel: onpointerup,
      style: {
        userSelect: 'none',
        WebkitUserSelect: 'none',
        ...(bar.orientation === 'vertical'
          ? { height: 'var(--scroll-area-thumb-height)' }
          : { width: 'var(--scroll-area-thumb-width)' }),
      },
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={thumbMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={thumbAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
