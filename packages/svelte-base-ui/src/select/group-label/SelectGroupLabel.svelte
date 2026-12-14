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
    const currentId = id;
    group.setLabelId(currentId);
    return () => {
      group.setLabelId((existingId) => (existingId === currentId ? undefined : existingId));
    };
  });

  const componentState: Record<string, never> = {};
  const renderProps = $derived([
    {
      id,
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
