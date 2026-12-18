<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { resolveRenderedId } from '../../internals/resolveRenderedId.svelte.js';
  import { usePopoverRootContext } from '../root/PopoverRootContext.svelte.js';
  import type { PopoverDescriptionProps } from '../types.js';

  let {
    id: idProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLParagraphElement | null | undefined>(),
    children,
    ...restProps
  }: PopoverDescriptionProps = $props();

  const generatedId = $props.id();
  const resolvedId = $derived(resolveRenderedId({ id: idProp, render }, generatedId) || undefined);
  let renderedId = $state<string | null | undefined>(undefined);
  const store = usePopoverRootContext();

  const id = $derived(
    (render && typeof document !== 'undefined' ? renderedId : resolvedId) || undefined,
  );

  const idObserverAttachment: Attachment<HTMLElement> = (node) => {
    const sync = () => {
      const next = node.getAttribute('id');
      untrack(() => {
        renderedId = next;
      });
    };
    sync();
    if (typeof MutationObserver === 'undefined') {
      return () => {
        untrack(() => {
          renderedId = undefined;
        });
      };
    }
    const observer = new MutationObserver(sync);
    observer.observe(node, { attributes: true, attributeFilter: ['id'] });
    return () => {
      observer.disconnect();
      untrack(() => {
        renderedId = undefined;
      });
    };
  };

  $effect.pre(() => {
    // An id-less description releases only its own id, in the cleanup of its previous id.
    if (id === undefined) {
      return undefined;
    }
    const currentId = id;
    store.descriptionElementId = currentId;
    return () => {
      if (store.descriptionElementId === currentId) {
        store.descriptionElementId = undefined;
      }
    };
  });

  const renderProps = $derived([{ id: resolvedId }, restProps]);
</script>

<Render
  defaultTagName="p"
  {render}
  state={{}}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={idObserverAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
