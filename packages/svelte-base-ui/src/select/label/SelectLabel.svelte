<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { useFieldRootContext } from '../../internals/field-root-context/index.js';
  import { useSelectRootContext } from '../SelectContext.svelte.js';
  import type { SelectLabelProps } from '../types.js';

  let {
    id: idProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: SelectLabelProps = $props();

  const generatedId = $props.id();
  const store = useSelectRootContext();
  const fieldCtx = useFieldRootContext();
  const id = $derived(idProp ?? generatedId);

  $effect.pre(() => {
    store.setLabelId(id);
    return () => {
      store.setLabelId(undefined);
    };
  });

  function onclick(): void {
    if (!store.disabled) {
      store.triggerElement?.focus();
    }
  }

  const renderProps = $derived([
    {
      id,
      onclick,
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={fieldCtx.state}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  {@render children?.()}
</Render>
