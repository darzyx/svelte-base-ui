<script lang="ts">
  import type { BaseUIComponentProps } from '../../types/index.js';
  import { Render } from '../../use-render/index.js';
  import { stateAttributesMapping } from '../stateAttributesMapping.js';
  import { useSwitchRootContext, type SwitchRootState } from '../root/SwitchRootContext.svelte.js';

  export type SwitchThumbState = SwitchRootState;

  export interface SwitchThumbProps
    extends BaseUIComponentProps<'span', SwitchThumbState, HTMLSpanElement> {}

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
  externalProps={restProps}
>
  {@render children?.()}
</Render>
