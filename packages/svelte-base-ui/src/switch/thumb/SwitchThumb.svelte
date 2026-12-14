<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { stateAttributesMapping } from '../stateAttributesMapping.js';
  import { useSwitchRootContext } from '../root/SwitchRootContext.svelte.js';
  import type { SwitchThumbProps } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLSpanElement | null | undefined>(),
    children,
    ...restProps
  }: SwitchThumbProps = $props();

  const getRootState = useSwitchRootContext();
  const componentState = $derived(getRootState());
</script>

<Render
  defaultTagName="span"
  {render}
  state={componentState}
  {stateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  props={[restProps]}
>
  {@render children?.()}
</Render>
