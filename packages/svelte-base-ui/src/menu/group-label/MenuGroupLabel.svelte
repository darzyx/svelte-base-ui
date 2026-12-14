<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { useMenuGroupContext } from '../MenuContext.svelte.js';
  import type { MenuGroupLabelProps } from '../types.js';

  let {
    id: idProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: MenuGroupLabelProps = $props();

  const generatedId = $props.id();
  const group = useMenuGroupContext();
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
