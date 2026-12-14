<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { useComboboxRootContext } from '../ComboboxContext.svelte.js';
  import type { ComboboxInputGroupProps } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ComboboxInputGroupProps = $props();

  const store = useComboboxRootContext();

  const groupAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      store.setInputGroupElement(node);
    });
    return () => {
      untrack(() => {
        if (store.inputGroupElement === node) {
          store.setInputGroupElement(null);
        }
      });
    };
  };

  const componentState: Record<string, never> = {};
  const renderProps = $derived([restProps]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={groupAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
