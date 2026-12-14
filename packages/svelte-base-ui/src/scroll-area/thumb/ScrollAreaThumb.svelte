<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import {
    useScrollAreaRootContext,
    useScrollAreaScrollbarContext,
  } from '../ScrollAreaContext.svelte.js';
  import type { ScrollAreaThumbProps, ScrollAreaThumbState } from '../types.js';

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

  const vertical = $derived(bar.orientation === 'vertical');

  const thumbAttachment: Attachment<HTMLElement> = (node) => {
    const orient = untrack(() => bar.orientation);
    const refObj = orient === 'vertical' ? area.thumbYRef : area.thumbXRef;
    refObj.current = node;

    return () => {
      if (refObj.current === node) {
        refObj.current = null;
      }
    };
  };

  const componentState = $derived<ScrollAreaThumbState>({
    scrolling: vertical ? area.scrollingY : area.scrollingX,
    orientation: bar.orientation,
  });

  const renderProps = $derived([
    {
      onpointerdown: area.handlePointerDown,
      onpointermove: area.handlePointerMove,
      onpointerup: area.handlePointerUp,
      onpointercancel: area.handlePointerUp,
      style: {
        visibility: area.hasMeasuredScrollbar ? undefined : 'hidden',
        ...(vertical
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
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={thumbAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
