<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createTransitionStatus } from '../../internals/createTransitionStatus.svelte.js';
  import { createOpenChangeComplete } from '../../internals/createOpenChangeComplete.svelte.js';
  import { transitionStatusMapping } from '../../internals/stateAttributesMapping.js';
  import { useSelectItemContext } from '../SelectContext.svelte.js';
  import type { SelectItemIndicatorProps, SelectItemIndicatorState } from '../types.js';

  let {
    keepMounted = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: SelectItemIndicatorProps = $props();

  const item = useSelectItemContext();

  let indicatorElement = $state.raw<HTMLElement | null>(null);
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

  const indicatorAttachment: Attachment<HTMLElement> = (node) => {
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

  const componentState = $derived<SelectItemIndicatorState>({
    selected: item.selected,
    highlighted: item.highlighted,
    disabled: item.disabled,
    transitionStatus: transition.transitionStatus,
  });

  const indicatorStateMapping = {
    ...transitionStatusMapping,
    highlighted: () => null,
    disabled: () => null,
  };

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
    stateAttributesMapping={indicatorStateMapping}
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
