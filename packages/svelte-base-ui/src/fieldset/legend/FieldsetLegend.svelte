<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { resolveRenderedId } from '../../internals/resolveRenderedId.svelte.js';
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
  const id = $derived(
    resolveRenderedId({ id: idProp ?? undefined, render }, generatedId) || undefined,
  );
  const root = useFieldsetRootContext();

  $effect.pre(() => {
    const currentId = id;
    if (!currentId) {
      return undefined;
    }
    root.setLegendId(currentId);
    return () => {
      if (root.legendId === currentId) {
        root.setLegendId(undefined);
      }
    };
  });

  const componentState = $derived<FieldsetLegendState>({ disabled: root.disabled });
  const renderProps = $derived([{ id }, restProps]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  {@render children?.()}
</Render>
