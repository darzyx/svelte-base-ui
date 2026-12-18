<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createLabel } from '../../internals/labelable-provider/index.js';
  import { useListboxRootContext } from '../root/ListboxRootContext.svelte.js';
  import type { ListboxLabelProps, ListboxLabelState } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: ListboxLabelProps = $props();

  const store = useListboxRootContext();

  const defaultLabelId = $derived(store.id ? `${store.id}-label` : undefined);
  let renderedId = $state<string | null | undefined>(undefined);

  const effectiveLabelId = $derived(
    (render ? (renderedId !== undefined ? renderedId : defaultLabelId) : defaultLabelId) ||
      undefined,
  );

  // Focus the list element directly, so a custom or changed `id` on the list can't break it.
  function focusList(): void {
    const listElement = store.state.listElement;
    if (listElement && !store.state.disabled) {
      listElement.focus({ focusVisible: true } as Parameters<HTMLElement['focus']>[0]);
    }
  }

  const label = createLabel({
    id: () => effectiveLabelId,
    native: () => false,
    setLabelId(nextId) {
      const current = effectiveLabelId;
      if (nextId === undefined) {
        if (store.labelId === current) {
          store.setLabelId(undefined);
        }
      } else {
        store.setLabelId(nextId);
      }
    },
    focusControl: focusList,
    labelsFieldControl: () => false,
  });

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

  const restWithoutId = $derived.by(() => {
    const copy = { ...restProps } as Record<PropertyKey, any>;
    delete copy.id;
    return copy;
  });

  const componentState: ListboxLabelState = {};
  const renderProps = $derived([label.props, restWithoutId]);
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
