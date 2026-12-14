<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { useSelectRootContext } from '../SelectContext.svelte.js';
  import type { SelectValueProps, SelectValueState } from '../types.js';

  let {
    placeholder: placeholderProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: SelectValueProps = $props();

  const store = useSelectRootContext();

  const isEmpty = $derived(store.isEmpty());

  const resolvedText = $derived.by(() => {
    if (isEmpty) {
      return placeholderProp ?? '';
    }
    const val = store.value;
    if (store.multiple && Array.isArray(val)) {
      return val.map((v) => store.getLabelForValue(v)).join(', ');
    }
    return store.getLabelForValue(val);
  });

  const componentState = $derived<SelectValueState>({
    value: store.value,
    placeholder: isEmpty,
  });

  const valueStateMapping = {
    value: () => null,
    placeholder(v: unknown) {
      return v ? { 'data-placeholder': '' } : null;
    },
  };

  const valueAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      store.setValueElement(node);
    });
    return () => {
      untrack(() => {
        if (store.valueElement === node) {
          store.setValueElement(null);
        }
      });
    };
  };

  const renderProps = $derived([restProps]);
</script>

<Render
  defaultTagName="span"
  {render}
  state={componentState}
  stateAttributesMapping={valueStateMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={valueAttachment}
  props={renderProps}
>
  {#if children}
    {@render (children as any)(store.value)}
  {:else}
    {resolvedText}
  {/if}
</Render>
