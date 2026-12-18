<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { clamp } from '../../utils/clamp.js';
  import { createFormatLocale } from '../../utils/createFormatLocale.svelte.js';
  import { formatRangeValue } from '../../utils/formatRangeValue.js';
  import { serializeStyle } from '../../utils/style.js';
  import { valueToPercent } from '../../utils/valueToPercent.js';
  import { visuallyHidden } from '../../utils/visuallyHidden.js';
  import type { ProgressRootProps, ProgressRootState, ProgressStatus } from '../types.js';
  import { setProgressRootContext } from './ProgressRootContext.svelte.js';
  import { progressStateAttributesMapping } from './stateAttributesMapping.js';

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
  }: ProgressRootProps = $props();

  let labelId = $state<string | undefined>(undefined);
  const formatLocale = createFormatLocale(() => locale);

  const computed = $derived.by(() => {
    let status: ProgressStatus = 'indeterminate';
    let percentageValue: number | null = null;
    let clampedValue: number | null = null;
    let formattedValue = '';
    let defaultAriaValueText = 'indeterminate progress';

    if (value != null && Number.isFinite(value)) {
      const rawPercentage = valueToPercent(value, min, max);
      percentageValue = clamp(Number.isNaN(rawPercentage) ? 0 : rawPercentage, 0, 100);
      clampedValue = clamp(value, min, max);
      status = clampedValue === max ? 'complete' : 'progressing';
      formattedValue = formatRangeValue(
        clampedValue,
        percentageValue,
        formatLocale.current,
        format,
      );
      defaultAriaValueText = formattedValue;
    }

    return { status, percentageValue, clampedValue, formattedValue, defaultAriaValueText };
  });

  const componentState = $derived<ProgressRootState>({ status: computed.status });

  setProgressRootContext({
    get clampedValue() {
      return computed.clampedValue;
    },
    get format() {
      return format;
    },
    get locale() {
      return locale;
    },
    get percentageValue() {
      return computed.percentageValue;
    },
    get state() {
      return componentState;
    },
    get value() {
      return value;
    },
    setLabelId(id) {
      labelId = id;
    },
  });

  const hiddenStyle = serializeStyle(visuallyHidden);

  const renderProps = $derived([
    {
      role: 'progressbar',
      'aria-labelledby': labelId,
      'aria-valuemax': max,
      'aria-valuemin': min,
      'aria-valuenow': computed.clampedValue ?? undefined,
      'aria-valuetext': getAriaValueText
        ? getAriaValueText(computed.formattedValue, value)
        : computed.defaultAriaValueText,
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={progressStateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  {@render children?.()}
  <span role="presentation" style={hiddenStyle}>x</span>
</Render>
