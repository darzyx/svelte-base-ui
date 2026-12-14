<script lang="ts">
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { useScrollAreaRootContext } from '../ScrollAreaContext.svelte.js';
  import type { ScrollAreaCornerProps } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: ScrollAreaCornerProps = $props();

  const area = useScrollAreaRootContext();

  const cornerAttachment: Attachment<HTMLElement> = (node) => {
    area.cornerRef.current = node;
    return () => {
      if (area.cornerRef.current === node) {
        area.cornerRef.current = null;
      }
    };
  };

  const renderProps = $derived([
    {
      'aria-hidden': true,
      style: {
        position: 'absolute',
        bottom: 0,
        insetInlineEnd: 0,
        width: `${area.cornerWidth}px`,
        height: `${area.cornerHeight}px`,
      },
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
  enabled={!area.cornerHidden}
  {render}
  state={{}}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={cornerAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
