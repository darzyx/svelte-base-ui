<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import {
    numberFieldStateAttributesMapping,
    useNumberFieldContext,
  } from '../NumberFieldContext.svelte.js';
  import type { NumberFieldGroupProps } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: NumberFieldGroupProps = $props();

  const nf = useNumberFieldContext();
</script>

<Render
  defaultTagName="div"
  {render}
  state={nf.state}
  stateAttributesMapping={numberFieldStateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  props={[{ role: 'group' }, restProps]}
>
  {@render children?.()}
</Render>
