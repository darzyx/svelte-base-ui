<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { resolveRenderedId } from '../../internals/resolveRenderedId.svelte.js';
  import { usePopoverRootContext } from '../root/PopoverRootContext.svelte.js';
  import type { PopoverTitleProps } from '../types.js';

  let {
    id: idProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLHeadingElement | null | undefined>(),
    children,
    ...restProps
  }: PopoverTitleProps = $props();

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
    // An id-less title releases only its own id, in the cleanup of its previous id.
    if (id === undefined) {
      return undefined;
    }
    const currentId = id;
    store.titleElementId = currentId;
    return () => {
      if (store.titleElementId === currentId) {
        store.titleElementId = undefined;
      }
    };
  });

  const renderProps = $derived([{ id: resolvedId }, restProps]);
</script>

<Render
  defaultTagName="h2"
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
