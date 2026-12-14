<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import type { StyleProperties } from '../../types/index.js';
  import type { MeterIndicatorProps, MeterIndicatorState } from '../types.js';
  import { useMeterRootContext } from '../root/MeterRootContext.svelte.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: MeterIndicatorProps = $props();

  const root = useMeterRootContext();
  const componentState: MeterIndicatorState = {};

  const indicatorStyle = $derived<StyleProperties>({
    insetInlineStart: 0,
    height: 'inherit',
    width: `${root.percentageValue}%`,
  });

  const internalProps = $derived([{ style: indicatorStyle }]);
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
</Render>
