<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { createFormatLocale } from '../../utils/createFormatLocale.svelte.js';
  import { formatRangeValue } from '../../utils/formatRangeValue.js';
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
  // Resolved here rather than in Root, since this part can hydrate independently.
  const formatLocale = createFormatLocale(() => root.locale);
  const formattedValue = $derived(
    formatRangeValue(root.clampedValue, root.percentageValue, formatLocale.current, root.format),
  );
  const componentState: MeterValueState = {};
  const renderProps = $derived([{ 'aria-hidden': true }, restProps]);
</script>

<Render
  defaultTagName="span"
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  {#if children}
    {@render children(formattedValue, root.value)}
  {:else}
    {formattedValue}
  {/if}
</Render>
