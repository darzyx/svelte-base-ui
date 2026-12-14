<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { useDialogRootContext } from '../root/DialogRootContext.svelte.js';
  import type { DialogDescriptionProps } from '../types.js';

  let {
    id: idProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: DialogDescriptionProps = $props();

  const generatedId = $props.id();
  const id = $derived(idProp ?? generatedId);
  const store = useDialogRootContext();

  $effect(() => {
    const currentId = id;
    store.descriptionElementId = currentId;
    return () => {
      if (store.descriptionElementId === currentId) {
        store.descriptionElementId = undefined;
      }
    };
  });
</script>

<Render
  defaultTagName="p"
  {render}
  state={{}}
  class={classProp}
  style={styleProp}
  bind:ref
  props={[{ id }, restProps]}
>
  {@render children?.()}
</Render>
