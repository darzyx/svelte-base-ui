<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import type { ProgressValueProps } from '../types.js';
  import { useProgressRootContext } from '../root/ProgressRootContext.svelte.js';
  import { progressStateAttributesMapping } from '../root/stateAttributesMapping.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLSpanElement | null | undefined>(),
    children,
    ...restProps
  }: ProgressValueProps = $props();

  const root = useProgressRootContext();
  const indeterminate = $derived(root.state.status === 'indeterminate');
  const formattedValueArg = $derived(indeterminate ? 'indeterminate' : root.formattedValue);
  const formattedValueDisplay = $derived(indeterminate ? null : root.formattedValue);

  const internalProps = [{ 'aria-hidden': true }];
</script>

<Render
  defaultTagName="span"
  {render}
  state={root.state}
  stateAttributesMapping={progressStateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  {internalProps}
  externalProps={restProps}
>
  {#if children}
    {@render children(formattedValueArg, root.value)}
  {:else if formattedValueDisplay !== null}
    {formattedValueDisplay}
  {/if}
</Render>
