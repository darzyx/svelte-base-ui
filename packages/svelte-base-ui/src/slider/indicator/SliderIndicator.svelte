<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import type { StyleProperties } from '../../types/index.js';
  import {
    sliderStateAttributesMapping,
    useSliderRootContext,
  } from '../SliderContext.svelte.js';
  import { valueToPercent } from '../utils.js';
  import type { SliderIndicatorProps } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: SliderIndicatorProps = $props();

  const slider = useSliderRootContext();

  const indicatorStyle = $derived.by<StyleProperties>(() => {
    const vertical = slider.orientation === 'vertical';
    const values = slider.values;
    const isRange = values.length > 1;

    const startPercent = isRange ? valueToPercent(values[0]!, slider.min, slider.max) : 0;
    const endPercent = valueToPercent(values[values.length - 1]!, slider.min, slider.max);
    const sizePercent = Math.max(0, endPercent - startPercent);

    if (vertical) {
      return {
        position: 'absolute',
        bottom: `${startPercent}%`,
        height: `${sizePercent}%`,
        width: 'inherit',
      };
    }

    return {
      position: 'absolute',
      insetInlineStart: `${startPercent}%`,
      width: `${sizePercent}%`,
      height: 'inherit',
    };
  });

  const renderProps = $derived([
    {
      style: indicatorStyle,
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={slider.state}
  stateAttributesMapping={sliderStateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  {@render children?.()}
</Render>
