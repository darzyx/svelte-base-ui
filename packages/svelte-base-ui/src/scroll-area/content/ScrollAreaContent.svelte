<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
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
      if (!hasInitialized) {
        hasInitialized = true;
        if (!computeOnInitialResize) {
          return;
        }
      }

      computeThumbPosition();
    });

    resizeObserver.observe(node);

    return () => {
      resizeObserver.disconnect();
    };
  };

  const renderProps = $derived([
    {
      role: 'presentation',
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
