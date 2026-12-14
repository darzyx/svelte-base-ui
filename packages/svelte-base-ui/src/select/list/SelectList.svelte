<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { LIST_FUNCTIONAL_STYLES } from '../utils.js';
  import {
    useSelectPositionerContext,
    useSelectRootContext,
  } from '../SelectContext.svelte.js';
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
  const positioner = useSelectPositionerContext();

  function onscroll(event: Event): void {
    const target = event.currentTarget as HTMLElement;
    if (store.scrollHandler) {
      store.scrollHandler(target);
    }
  }

  const listAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      store.setListElement(node);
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
      id: `${store.triggerId}-list`,
      role: 'listbox',
      'aria-multiselectable': store.multiple ? 'true' : undefined,
      'aria-readonly': store.readOnly ? 'true' : undefined,
      ...(positioner.alignItemWithTriggerActive ? { style: LIST_FUNCTIONAL_STYLES } : undefined),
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
