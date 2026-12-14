<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { useComboboxGroupContext } from '../ComboboxContext.svelte.js';
  import type { ComboboxGroupLabelProps } from '../types.js';

  let {
    id: idProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ComboboxGroupLabelProps = $props();

  const generatedId = $props.id();
  const group = useComboboxGroupContext();
  const id = $derived(idProp ?? generatedId);

  $effect.pre(() => {
    group.setLabelId(id);
    return () => {
      group.setLabelId(undefined);
    };
  });

  const componentState: Record<string, never> = {};
  const renderProps = $derived([
    {
      id,
      role: 'presentation',
    },
    restProps,
  ]);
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
