<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import type { MeterLabelProps, MeterLabelState } from '../types.js';
  import { useMeterRootContext } from '../root/MeterRootContext.svelte.js';

  let {
    id: idProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLSpanElement | null | undefined>(),
    children,
    ...restProps
  }: MeterLabelProps = $props();

  const generatedId = $props.id();
  const id = $derived(idProp ?? generatedId);
  const root = useMeterRootContext();

  $effect.pre(() => {
    root.setLabelId(id);
    return () => {
      root.setLabelId(undefined);
    };
  });

  const componentState: MeterLabelState = {};
  const internalProps = $derived([{ id }]);
</script>

<Render
  defaultTagName="span"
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
