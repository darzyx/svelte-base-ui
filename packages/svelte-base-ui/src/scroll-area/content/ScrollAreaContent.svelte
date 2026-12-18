<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { SCROLL_AREA_CONTENT_CLASS } from '../constants.js';
  import {
    scrollAreaOverflowStateMapping,
    useScrollAreaRootContext,
    useScrollAreaViewportContext,
  } from '../ScrollAreaContext.svelte.js';
  import type { ScrollAreaContentProps } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: ScrollAreaContentProps = $props();

  const { computeThumbPosition } = useScrollAreaViewportContext();
  const area = useScrollAreaRootContext();

  const computeOnInitialResize = untrack(() => area.hasMeasuredScrollbar);

  const contentAttachment: Attachment<HTMLElement> = (node) => {
    if (typeof ResizeObserver === 'undefined') {
      return undefined;
    }

    let hasInitialized = false;
    const resizeObserver = new ResizeObserver(() => {
      // ResizeObserver fires once upon observing. Skip that initial call to avoid
      // double-calculating the thumb position on mount, unless the content mounted
      // after the viewport's initial measurement (in which case this fire is what
      // brings the overflow state in sync).
      if (hasInitialized || computeOnInitialResize) {
        computeThumbPosition();
      }
      hasInitialized = true;
    });

    resizeObserver.observe(node);

    return () => {
      resizeObserver.disconnect();
    };
  };

  const renderProps = $derived([
    {
      role: 'presentation',
      class: SCROLL_AREA_CONTENT_CLASS,
      style: {
        minWidth: 'fit-content',
      },
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={area.state}
  stateAttributesMapping={scrollAreaOverflowStateMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={contentAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
