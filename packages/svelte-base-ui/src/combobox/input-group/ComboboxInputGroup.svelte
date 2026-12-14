<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { contains } from '../../floating/index.js';
  import type { BaseUIEvent } from '../../types/index.js';
  import { useComboboxRootContext } from '../ComboboxContext.svelte.js';
  import { handleInputPress } from '../utils/handleInputPress.js';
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

  function onmousedown(event: BaseUIEvent<MouseEvent>): void {
    handleInputPress(event, store, store.disabled, (target) =>
      contains(store.chipsElement, target),
    );
  }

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
  const renderProps = $derived([
    {
      role: 'group',
      onmousedown,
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
  attachment={groupAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
