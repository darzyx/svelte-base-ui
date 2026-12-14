<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { useComboboxRootContext } from '../ComboboxContext.svelte.js';
  import type { ComboboxChipsProps } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ComboboxChipsProps = $props();

  const store = useComboboxRootContext();

  const chipsAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      store.setChipsElement(node);
    });
    return () => {
      untrack(() => {
        if (store.chipsElement === node) {
          store.setChipsElement(null);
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
  attachment={chipsAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
