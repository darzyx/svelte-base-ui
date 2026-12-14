<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { useAccordionItemContext } from '../item/AccordionItemContext.svelte.js';
  import { accordionStateAttributesMapping } from '../item/stateAttributesMapping.js';
  import type { AccordionHeaderProps } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLHeadingElement | null | undefined>(),
    children,
    ...restProps
  }: AccordionHeaderProps = $props();

  const item = useAccordionItemContext();
</script>

<Render
  defaultTagName="h3"
  {render}
  state={item.state}
  stateAttributesMapping={accordionStateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  props={[restProps]}
>
  {@render children?.()}
</Render>
