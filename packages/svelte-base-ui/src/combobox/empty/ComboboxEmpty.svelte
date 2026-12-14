<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { useComboboxRootContext } from '../ComboboxContext.svelte.js';
  import { createInitialLiveRegionTextMutation } from '../utils/createInitialLiveRegionTextMutation.svelte.js';
  import type { ComboboxEmptyProps } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ComboboxEmptyProps = $props();

  const store = useComboboxRootContext();
  const isEmpty = $derived(store.isEmpty);
  const liveRegionAttachment = createInitialLiveRegionTextMutation(() => isEmpty);

  const emptyAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      store.setEmptyPresent(true);
    });
    const cleanupLive = liveRegionAttachment(node);
    return () => {
      cleanupLive?.();
      untrack(() => {
        store.setEmptyPresent(false);
      });
    };
  };

  const componentState: Record<string, never> = {};
  const renderProps = $derived([
    {
      role: 'status',
      'aria-live': 'polite' as const,
      'aria-atomic': 'true' as const,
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
  attachment={emptyAttachment}
  props={renderProps}
>
  {#if isEmpty}
    {@render children?.()}
  {/if}
</Render>
