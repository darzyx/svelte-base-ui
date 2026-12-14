<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import type { FieldsetLegendProps, FieldsetLegendState } from '../types.js';
  import { useFieldsetRootContext } from '../root/FieldsetRootContext.svelte.js';

  let {
    id: idProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: FieldsetLegendProps = $props();

  const generatedId = $props.id();
  const id = $derived(idProp ?? generatedId);
  const root = useFieldsetRootContext();

  $effect.pre(() => {
    root.setLegendId(id);
    return () => {
      root.setLegendId(undefined);
    };
  });

  const componentState: FieldsetLegendState = {};
  const internalProps = $derived([{ id }]);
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
