<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createTransitionStatus } from '../../internals/createTransitionStatus.svelte.js';
  import { createOpenChangeComplete } from '../../internals/createOpenChangeComplete.svelte.js';
  import { transitionStatusMapping } from '../../internals/stateAttributesMapping.js';
  import { useListboxItemContext } from '../item/ListboxItemContext.svelte.js';
  import type { ListboxItemIndicatorProps, ListboxItemIndicatorState } from '../types.js';

  let {
    keepMounted = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLSpanElement | null | undefined>(),
    children,
    ...restProps
  }: ListboxItemIndicatorProps = $props();

  const item = useListboxItemContext();

  let indicatorElement = $state.raw<HTMLSpanElement | null>(null);
  const transition = createTransitionStatus(() => item.selected);

  createOpenChangeComplete({
    enabled: () => !item.selected,
    open: () => item.selected,
    getElement: () => indicatorElement,
    onComplete() {
      if (!item.selected) {
        transition.setMounted(false);
      }
    },
  });

  const shouldRender = $derived(keepMounted || item.selected);

  const indicatorAttachment: Attachment<HTMLSpanElement> = (node) => {
    untrack(() => {
      indicatorElement = node;
    });
    return () => {
      untrack(() => {
        if (indicatorElement === node) {
          indicatorElement = null;
        }
      });
    };
  };

  const componentState = $derived<ListboxItemIndicatorState>({
    selected: item.selected,
    transitionStatus: transition.transitionStatus,
  });

  const renderProps = $derived([
    {
      'aria-hidden': 'true' as const,
    },
    restProps,
  ]);
</script>

{#if shouldRender}
  <Render
    defaultTagName="span"
    {render}
    state={componentState}
    stateAttributesMapping={transitionStatusMapping}
    class={classProp}
    style={styleProp}
    bind:ref
    attachment={indicatorAttachment}
    props={renderProps}
  >
    {#if children}
      {@render children()}
    {:else}
      ✔️
    {/if}
  </Render>
{/if}
