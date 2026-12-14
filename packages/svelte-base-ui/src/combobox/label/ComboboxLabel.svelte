<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { useFieldRootContext } from '../../internals/field-root-context/index.js';
  import { useComboboxRootContext } from '../ComboboxContext.svelte.js';
  import type { ComboboxLabelProps } from '../types.js';

  let {
    id: idProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ComboboxLabelProps = $props();

  const generatedId = $props.id();
  const store = useComboboxRootContext();
  const fieldCtx = useFieldRootContext();
  const id = $derived(idProp ?? generatedId);

  $effect.pre(() => {
    store.setLabelId(id);
    return () => {
      store.setLabelId(undefined);
    };
  });

  const renderProps = $derived([
    {
      id,
      for: store.inputId,
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="label"
  {render}
  state={fieldCtx.state}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  {@render children?.()}
</Render>
