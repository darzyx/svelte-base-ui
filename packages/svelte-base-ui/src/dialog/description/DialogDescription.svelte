<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { resolveRenderedId } from '../../internals/resolveRenderedId.svelte.js';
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
  const propId = $derived(resolveRenderedId({ id: idProp }, generatedId));
  const store = useDialogRootContext();

  const labelAttachment: Attachment<HTMLElement> = (node) => {
    let registeredId: string | undefined;

    const syncId = () => {
      const nextId = node.id || undefined;
      if (nextId === registeredId) {
        return;
      }
      untrack(() => {
        if (registeredId !== undefined && store.descriptionElementId === registeredId) {
          store.descriptionElementId = undefined;
        }
        registeredId = nextId;
        if (nextId !== undefined) {
          store.descriptionElementId = nextId;
        }
      });
    };

    syncId();

    $effect(() => {
      void propId;
      void render;
      syncId();
    });

    let observer: MutationObserver | undefined;
    if (typeof MutationObserver !== 'undefined') {
      observer = new MutationObserver(syncId);
      observer.observe(node, { attributes: true, attributeFilter: ['id'] });
    }

    return () => {
      observer?.disconnect();
      untrack(() => {
        if (registeredId !== undefined && store.descriptionElementId === registeredId) {
          store.descriptionElementId = undefined;
        }
        registeredId = undefined;
      });
    };
  };
</script>

<Render
  defaultTagName="p"
  {render}
  state={{}}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={labelAttachment}
  props={[{ id: propId }, restProps]}
>
  {@render children?.()}
</Render>
