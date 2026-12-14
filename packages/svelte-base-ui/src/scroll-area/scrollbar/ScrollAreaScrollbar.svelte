<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { useDirection } from '../../direction-provider/index.js';
  import {
    setScrollAreaScrollbarContext,
    useScrollAreaRootContext,
  } from '../ScrollAreaContext.svelte.js';
  import type { ScrollAreaScrollbarProps, ScrollAreaScrollbarState } from '../types.js';

  const scrollbarStateMapping: StateAttributesMapping<ScrollAreaScrollbarState> = {
    hovering(value) {
      return value ? { 'data-hovering': '' } : null;
    },
    scrolling(value) {
      return value ? { 'data-scrolling': '' } : null;
    },
    orientation(value) {
      return { 'data-orientation': value };
    },
  };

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

  const hasOverflow = $derived(
    orientation === 'horizontal' ? area.hasOverflowX : area.hasOverflowY,
  );
  const scrolling = $derived(
    orientation === 'horizontal' ? area.scrollingX : area.scrollingY,
  );
  const enabled = $derived(hasOverflow || keepMounted);

  let barEl = $state.raw<HTMLElement | null>(null);

  const barAttachment: Attachment<HTMLElement> = (node) => {
    const orient = untrack(() => orientation);
    untrack(() => {
      barEl = node;
      area.setScrollbarElement(orient, node);
    });
    return () => {
      untrack(() => {
        if (barEl === node) {
          barEl = null;
        }
        area.setScrollbarElement(orient, null);
      });
    };
  };

  function onpointerdown(event: PointerEvent): void {
    if (event.button !== 0 || event.target !== barEl) return;
    const vp = area.viewportElement;
    if (!vp || !barEl) return;
    event.preventDefault();

    const rect = barEl.getBoundingClientRect();
    if (orientation === 'vertical') {
      const ratio = (event.clientY - rect.top) / Math.max(1, rect.height);
      vp.scrollTop = ratio * (vp.scrollHeight - vp.clientHeight);
    } else {
      const ratio = (event.clientX - rect.left) / Math.max(1, rect.width);
      const maxScrollX = vp.scrollWidth - vp.clientWidth;
      vp.scrollLeft =
        direction.current === 'rtl' ? -(1 - ratio) * maxScrollX : ratio * maxScrollX;
    }
    area.handleScroll();
  }

  function onmousedown(event: MouseEvent): void {
    event.preventDefault();
  }

  const componentState = $derived<ScrollAreaScrollbarState>({
    hovering: area.hovering,
    scrolling,
    orientation,
  });

  const renderProps = $derived([
    {
      role: 'presentation',
      hidden: !hasOverflow && keepMounted,
      onpointerdown,
      onmousedown,
      style: {
        position: 'absolute',
        ...(orientation === 'vertical'
          ? {
              top: 0,
              bottom: `${area.cornerHeight}px`,
              insetInlineEnd: 0,
              '--scroll-area-thumb-height': `${area.thumbHeight}px`,
            }
          : {
              insetInlineStart: 0,
              insetInlineEnd: `${area.cornerWidth}px`,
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
  {enabled}
  {render}
  state={componentState}
  stateAttributesMapping={scrollbarStateMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={barAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
