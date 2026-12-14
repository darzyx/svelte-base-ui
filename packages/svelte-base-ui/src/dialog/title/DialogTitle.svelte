<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { useDialogRootContext } from '../root/DialogRootContext.svelte.js';
  import type { DialogTitleProps } from '../types.js';

  let {
    id: idProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: DialogTitleProps = $props();

  const generatedId = $props.id();
  const id = $derived(idProp ?? generatedId);
  const store = useDialogRootContext();

  $effect(() => {
    const currentId = id;
    store.titleElementId = currentId;
    return () => {
      if (store.titleElementId === currentId) {
        store.titleElementId = undefined;
      }
    };
  });
</script>

<Render
  defaultTagName="h2"
  {render}
  state={{}}
  class={classProp}
  style={styleProp}
  bind:ref
  props={[{ id }, restProps]}
>
  {@render children?.()}
</Render>
