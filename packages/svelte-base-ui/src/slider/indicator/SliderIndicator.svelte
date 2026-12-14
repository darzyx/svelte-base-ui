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
    const inset = slider.inset;

    const start = inset
      ? slider.indicatorPosition[0]
      : valueToPercent(values[0]!, slider.min, slider.max);
    const end = inset
      ? slider.indicatorPosition[1]
      : valueToPercent(values[values.length - 1]!, slider.min, slider.max);

    const styles: StyleProperties = {
      visibility:
        inset && (start === undefined || (isRange && end === undefined)) ? 'hidden' : undefined,
      position: vertical ? 'absolute' : 'relative',
      [vertical ? 'width' : 'height']: 'inherit',
    };

    let startValue = `${start ?? 0}%`;
    let sizeValue = `${Math.max(0, (end ?? 0) - (start ?? 0))}%`;

    if (inset) {
      styles['--start-position'] = startValue;
      startValue = 'var(--start-position)';
      if (isRange) {
        styles['--relative-size'] = sizeValue;
        sizeValue = 'var(--relative-size)';
      }
    }

    styles[vertical ? 'bottom' : 'insetInlineStart'] = isRange ? startValue : 0;
    styles[vertical ? 'height' : 'width'] = isRange ? sizeValue : startValue;

    return styles;
  });

  const renderProps = $derived([
    {
      'data-base-ui-slider-indicator': slider.renderBeforeHydration ? '' : undefined,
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
