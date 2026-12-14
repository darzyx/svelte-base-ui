<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import type { MeterTrackProps, MeterTrackState } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: MeterTrackProps = $props();

  const componentState: MeterTrackState = {};
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  externalProps={restProps}
>
  {@render children?.()}
</Render>
