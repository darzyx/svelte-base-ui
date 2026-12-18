<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { createFormatLocale } from '../../utils/createFormatLocale.svelte.js';
  import { formatRangeValue } from '../../utils/formatRangeValue.js';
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
  // Resolved here rather than in Root, since this part can hydrate independently.
  const formatLocale = createFormatLocale(() => root.locale);
  const formattedValue = $derived(
    formatRangeValue(root.clampedValue, root.percentageValue, formatLocale.current, root.format),
  );
  const indeterminate = $derived(root.state.status === 'indeterminate');
  const formattedValueArg = $derived(indeterminate ? 'indeterminate' : formattedValue);
  const formattedValueDisplay = $derived(indeterminate ? null : formattedValue);

  const renderProps = $derived([{ 'aria-hidden': true }, restProps]);
</script>

<Render
  defaultTagName="span"
  {render}
  state={root.state}
  stateAttributesMapping={progressStateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  {#if children}
    {@render children(formattedValueArg, root.value)}
  {:else if formattedValueDisplay !== null}
    {formattedValueDisplay}
  {/if}
</Render>
