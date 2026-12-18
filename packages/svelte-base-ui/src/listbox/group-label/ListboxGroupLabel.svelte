<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { resolveRenderedId } from '../../internals/resolveRenderedId.svelte.js';
  import { Render } from '../../use-render/index.js';
  import { useListboxGroupContext } from '../group/ListboxGroupContext.svelte.js';
  import type { ListboxGroupLabelProps, ListboxGroupLabelState } from '../types.js';

  let {
    id: idProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: ListboxGroupLabelProps = $props();

  const generatedId = $props.id();
  const group = useListboxGroupContext();
  const resolvedId = $derived(resolveRenderedId({ id: idProp, render }, generatedId));
  let renderedId = $state<string | null | undefined>(undefined);

  const labelId = $derived(
    (render ? (renderedId !== undefined ? renderedId : resolvedId) : resolvedId) || undefined,
  );

  const idObserverAttachment: Attachment<HTMLDivElement> = (node) => {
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
    const currentId = labelId;
    group.setLabelId(currentId);
    return () => {
      if (currentId !== undefined) {
        group.clearLabelId(currentId);
      } else {
        group.setLabelId(undefined);
      }
    };
  });

  const componentState: ListboxGroupLabelState = {};
  const renderProps = $derived([
    {
      id: resolvedId,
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
  attachment={idObserverAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
