<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { clamp } from '../../utils/clamp.js';
  import { formatNumber } from '../../utils/formatNumber.js';
  import { serializeStyle } from '../../utils/style.js';
  import { valueToPercent } from '../../utils/valueToPercent.js';
  import { visuallyHidden } from '../../utils/visuallyHidden.js';
  import type { MeterRootProps, MeterRootState } from '../types.js';
  import { setMeterRootContext } from './MeterRootContext.svelte.js';

  let {
    format,
    getAriaValueText,
    locale,
    max = 100,
    min = 0,
    value,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: MeterRootProps = $props();

  let labelId = $state<string | undefined>(undefined);

  const computed = $derived.by(() => {
    const rawPercentage = valueToPercent(value, min, max);
    const percentageValue = clamp(Number.isNaN(rawPercentage) ? 0 : rawPercentage, 0, 100);
    const clampedValue = clamp(Number.isNaN(value) ? min : value, min, max);
    const formattedValue = format
      ? formatNumber(clampedValue, locale, format)
      : formatNumber(percentageValue / 100, locale, { style: 'percent' });
    const ariaValueText = getAriaValueText
      ? getAriaValueText(formattedValue, value)
      : formattedValue;
    return { percentageValue, clampedValue, formattedValue, ariaValueText };
  });

  setMeterRootContext({
    get formattedValue() {
      return computed.formattedValue;
    },
    get percentageValue() {
      return computed.percentageValue;
    },
    get value() {
      return value;
    },
    setLabelId(id) {
      labelId = id;
    },
  });

  const componentState: MeterRootState = {};
  const hiddenStyle = serializeStyle(visuallyHidden);

  const internalProps = $derived([
    {
      role: 'meter',
      'aria-labelledby': labelId,
      'aria-valuemax': max,
      'aria-valuemin': min,
      'aria-valuenow': computed.clampedValue,
      'aria-valuetext': computed.ariaValueText,
    },
  ]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  {internalProps}
  externalProps={restProps}
>
  {@render children?.()}
  <span role="presentation" style={hiddenStyle}>x</span>
</Render>
