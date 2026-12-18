<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { resolveRenderedId } from '../../internals/resolveRenderedId.svelte.js';
  import { useToastRootContext } from '../ToastContext.svelte.js';
  import { isRenderableNode } from '../utils/isRenderableNode.js';
  import type { ToastTitleProps, ToastTitleState } from '../types.js';

  let {
    id: idProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ToastTitleProps = $props();

  const generatedId = $props.id();
  const resolvedId = $derived(resolveRenderedId({ id: idProp, render }, generatedId) || undefined);
  let renderedId = $state<string | null | undefined>(undefined);
  const root = useToastRootContext();

  const fallbackContent = $derived(root.toast.title);
  const shouldRender = $derived(children !== undefined || isRenderableNode(fallbackContent));
  const id = $derived(
    (render ? (renderedId !== undefined ? renderedId : resolvedId) : resolvedId) || undefined,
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
    // An id-less part releases only its own id, in the cleanup of its previous id.
    if (!shouldRender || id === undefined) {
      return undefined;
    }
    const currentId = id;
    root.setTitleId(currentId);
    return () => {
      root.clearTitleId(currentId);
    };
  });

  const componentState = $derived<ToastTitleState>({ type: root.toast.type });
</script>

<Render
  defaultTagName="h2"
  enabled={shouldRender}
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={idObserverAttachment}
  props={[{ id: resolvedId }, restProps]}
>
  {#if children}
    {@render children()}
  {:else}
    {fallbackContent}
  {/if}
</Render>
