<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { createFormatLocale } from '../../utils/createFormatLocale.svelte.js';
  import { sliderStateAttributesMapping, useSliderRootContext } from '../SliderContext.svelte.js';
  import { formatSliderNumber } from '../utils.js';
  import type { SliderValueProps } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLOutputElement | null | undefined>(),
    children,
    ...restProps
  }: SliderValueProps = $props();

  const slider = useSliderRootContext();
  // Resolved here rather than in Root, since this part can hydrate independently.
  const formatLocale = createFormatLocale(() => slider.locale);

  const outputFor = $derived(slider.thumbInputIds.join(' ').trim() || undefined);

  const formattedValues = $derived(
    slider.values.map((v) => formatSliderNumber(v, formatLocale.current, slider.format)),
  );

  const defaultOutput = $derived(formattedValues.join(' – '));
</script>

<Render
  defaultTagName="output"
  {render}
  state={slider.state}
  stateAttributesMapping={sliderStateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  props={[{ 'aria-live': 'off', for: outputFor }, restProps]}
>
  {#if children}
    {@render (children as any)(formattedValues, slider.values)}
  {:else}
    {defaultOutput}
  {/if}
</Render>
