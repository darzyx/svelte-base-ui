<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { useSelectGroupContext } from '../SelectContext.svelte.js';
  import type { SelectGroupLabelProps } from '../types.js';

  let {
    id: idProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: SelectGroupLabelProps = $props();

  const generatedId = $props.id();
  const group = useSelectGroupContext();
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
