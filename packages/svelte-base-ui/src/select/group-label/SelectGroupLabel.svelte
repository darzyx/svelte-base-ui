<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { resolveRenderedId } from '../../internals/resolveRenderedId.svelte.js';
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
  const resolvedId = $derived(resolveRenderedId({ id: idProp, render }, generatedId));
  let renderedId = $state<string | null | undefined>(undefined);

  const labelId = $derived(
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
    const currentId = labelId;
    group.setLabelId(currentId);
    return () => {
      group.setLabelId((existingId) => (existingId === currentId ? undefined : existingId));
    };
  });

  const componentState: Record<string, never> = {};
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
  attachment={render ? idObserverAttachment : undefined}
  props={renderProps}
>
  {@render children?.()}
</Render>
