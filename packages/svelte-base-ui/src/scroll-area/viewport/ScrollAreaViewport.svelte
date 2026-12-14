<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import {
    scrollAreaOverflowStateMapping,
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

  const viewportAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      area.setViewportElement(node);
    });
    return () => {
      untrack(() => {
        if (area.viewportElement === node) {
          area.setViewportElement(null);
        }
      });
    };
  };

  const renderProps = $derived([
    {
      role: 'presentation',
      tabindex: area.hasOverflowX || area.hasOverflowY ? 0 : undefined,
      onscroll: area.handleScroll,
      style: {
        overflow: 'scroll',
        scrollbarWidth: 'none',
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
  attachment={viewportAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
