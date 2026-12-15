<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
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

  const hasSelectedValue = $derived(store.hasSelectedValue);
  const shouldCheckNullItemLabel = $derived(
    !hasSelectedValue && placeholderProp != null && children == null,
  );
  const hasNullLabel = $derived(store.hasNullItemLabel(shouldCheckNullItemLabel));

  const showPlaceholder = $derived(shouldCheckNullItemLabel && !hasNullLabel);

  const resolvedMultipleLabels = $derived.by<unknown[]>(() => {
    const val = store.value;
    if (!Array.isArray(val)) return [];
    return val.map((v) => store.getResolvedLabel(v));
  });

  const resolvedSingleLabel = $derived.by<unknown>(() => {
    if (Array.isArray(store.value)) return '';
    return store.getResolvedLabel(store.value);
  });

  function isSnippet(val: unknown): val is Snippet {
    return typeof val === 'function';
  }

  const componentState = $derived<SelectValueState>({
    value: store.value,
    placeholder: !hasSelectedValue,
  });

  const valueStateMapping = {
    value: () => null,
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
  const VALUE_SEPARATOR = ', ';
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
  {:else if showPlaceholder}
    {#if isSnippet(placeholderProp)}
      {@render placeholderProp()}
    {:else}
      {placeholderProp}
    {/if}
  {:else if Array.isArray(store.value)}
    {#each resolvedMultipleLabels as label, idx (idx)}
      {#if idx > 0}{VALUE_SEPARATOR}{/if}{#if isSnippet(label)}{@render label()}{:else}{label ??
          ''}{/if}
    {/each}
  {:else if isSnippet(resolvedSingleLabel)}
    {@render resolvedSingleLabel()}
  {:else}
    {resolvedSingleLabel ?? ''}
  {/if}
</Render>
