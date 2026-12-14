<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { useSelectRootContext } from '../SelectContext.svelte.js';
  import type { SelectListProps } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: SelectListProps = $props();

  const store = useSelectRootContext();

  function onscroll(event: Event): void {
    store.updateScrollArrows(event.currentTarget as HTMLElement);
  }

  const listAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      store.setListElement(node);
      store.updateScrollArrows(node);
    });
    return () => {
      untrack(() => {
        if (store.listElement === node) {
          store.setListElement(null);
        }
      });
    };
  };

  const componentState: Record<string, never> = {};

  const renderProps = $derived([
    {
      id: store.floatingId,
      role: 'listbox',
      'aria-multiselectable': store.multiple ? 'true' : undefined,
      onscroll,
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
  attachment={listAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
