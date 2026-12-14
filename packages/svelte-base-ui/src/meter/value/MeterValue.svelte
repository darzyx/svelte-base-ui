<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import type { MeterValueProps, MeterValueState } from '../types.js';
  import { useMeterRootContext } from '../root/MeterRootContext.svelte.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLSpanElement | null | undefined>(),
    children,
    ...restProps
  }: MeterValueProps = $props();

  const root = useMeterRootContext();
  const componentState: MeterValueState = {};
  const internalProps = [{ 'aria-hidden': true }];
</script>

<Render
  defaultTagName="span"
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  {internalProps}
  externalProps={restProps}
>
  {#if children}
    {@render children(root.formattedValue, root.value)}
  {:else}
    {root.formattedValue}
  {/if}
</Render>
