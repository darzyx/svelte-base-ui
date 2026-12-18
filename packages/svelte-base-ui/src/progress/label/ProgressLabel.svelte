<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { resolveRenderedId } from '../../internals/resolveRenderedId.svelte.js';
  import { Render } from '../../use-render/index.js';
  import type { ProgressLabelProps } from '../types.js';
  import { useProgressRootContext } from '../root/ProgressRootContext.svelte.js';
  import { progressStateAttributesMapping } from '../root/stateAttributesMapping.js';

  let {
    id: idProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLSpanElement | null | undefined>(),
    children,
    ...restProps
  }: ProgressLabelProps = $props();

  const generatedId = $props.id();
  const resolvedId = $derived(resolveRenderedId({ id: idProp, render }, generatedId));
  let renderedId = $state<string | null | undefined>(undefined);
  const root = useProgressRootContext();

  const labelId = $derived(
    (render ? (renderedId !== undefined ? renderedId : resolvedId) : resolvedId) || undefined,
  );

  const idObserverAttachment: Attachment<HTMLSpanElement> = (node) => {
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
    root.setLabelId(labelId);
    return () => {
      root.setLabelId(undefined);
    };
  });

  const renderProps = $derived([{ id: resolvedId }, restProps]);
</script>

<Render
  defaultTagName="span"
  {render}
  state={root.state}
  stateAttributesMapping={progressStateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={render ? idObserverAttachment : undefined}
  props={renderProps}
>
  {@render children?.()}
</Render>
