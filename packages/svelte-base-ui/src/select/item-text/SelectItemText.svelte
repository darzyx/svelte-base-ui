<script lang="ts">
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { useSelectItemContext } from '../SelectContext.svelte.js';
  import type { SelectItemTextProps } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: SelectItemTextProps = $props();

  const item = useSelectItemContext();

  const textAttachment: Attachment<HTMLElement> = (node) => {
    item.setTextElement(node);
    item.setTextLabel(node.textContent?.trim() ?? '');
    return () => {
      item.setTextElement(null);
    };
  };

  const componentState: Record<string, never> = {};
  const renderProps = $derived([restProps]);
</script>

<Render
  defaultTagName="span"
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={textAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
