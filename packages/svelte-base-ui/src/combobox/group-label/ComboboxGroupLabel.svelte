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
    const currentId = id;
    group.setLabelId(currentId);
    return () => {
      group.clearLabelId(currentId);
    };
  });

  const componentState: Record<string, never> = {};
  const renderProps = $derived([
    {
      id,
      role: 'presentation',
      'aria-hidden': 'true' as const,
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
