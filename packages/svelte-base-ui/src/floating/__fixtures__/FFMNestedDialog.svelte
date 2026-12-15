<script lang="ts">
  import type { Snippet } from 'svelte';
  import { mergeProps } from '../../merge-props/index.js';
  import {
    FloatingFocusManager,
    FloatingNode,
    FloatingPortal,
    FloatingRootStore,
    FloatingTree,
    createClick,
    createDismiss,
    createFloating,
    createFloatingNodeId,
    useFloatingParentNodeId,
  } from '../index.js';
  import Self from './FFMNestedDialog.svelte';

  interface Props {
    scenario: 'nested-return' | 'non-focusable-ref' | 'mixed-modality';
    wrapTree?: boolean;
    controlledOpen?: boolean;
    modal?: boolean;
    triggerTestId?: string;
    nonFocusableWrapper?: boolean;
    renderContent?: Snippet<[{ close: () => void }]>;
    sideChildren?: Snippet;
  }

  let {
    scenario,
    wrapTree = true,
    controlledOpen,
    modal = true,
    triggerTestId,
    nonFocusableWrapper = false,
    renderContent,
    sideChildren,
  }: Props = $props();

  const parentId = useFloatingParentNodeId();
  const needsTree = $derived(
    (scenario === 'nested-return' || scenario === 'mixed-modality') && wrapTree && parentId == null,
  );

  let internalOpen = $state(false);
  let sideDialogOpen = $state(false);
  const open = $derived(controlledOpen !== undefined ? controlledOpen : internalOpen);

  const uid = $props.id();
  const nodeId = createFloatingNodeId(uid);

  let refEl = $state.raw<HTMLElement | null>(null);
  let floatingEl = $state.raw<HTMLElement | null>(null);

  const rootStore = new FloatingRootStore({
    open: () => open,
    onOpenChange(next) {
      internalOpen = next;
    },
  });

  createFloating({
    rootContext: rootStore,
    nodeId: () => nodeId,
  });

  $effect(() => {
    rootStore.setReferenceElement(refEl);
    rootStore.setFloatingElement(floatingEl);
  });

  const click = createClick(rootStore);
  const dismiss = createDismiss(rootStore, { bubbles: () => false });

  const refProps = $derived(mergeProps(click().reference ?? {}, dismiss().reference ?? {}));
  const floatProps = $derived(mergeProps(click().floating ?? {}, dismiss().floating ?? {}));
</script>

{#if needsTree}
  <FloatingTree>
    {#if scenario === 'nested-return'}
      <Self scenario="nested-return" wrapTree={false} triggerTestId="open-dialog">
        {#snippet renderContent({ close })}
          <Self scenario="nested-return" wrapTree={false} triggerTestId="open-nested-dialog">
            {#snippet renderContent({ close: closeNested })}
              <button
                onclick={closeNested}
                data-testid="close-nested-dialog"
                aria-label="close-nested"
              ></button>
            {/snippet}
          </Self>
          <button onclick={close} data-testid="close-dialog" aria-label="close-dialog"></button>
        {/snippet}
      </Self>
    {:else if scenario === 'mixed-modality'}
      <Self scenario="mixed-modality" wrapTree={false} modal={false} triggerTestId="open-dialog">
        {#snippet renderContent({ close })}
          <button onclick={close} data-testid="close-dialog" aria-label="close-dialog"></button>
          <button
            onclick={() => (sideDialogOpen = true)}
            data-testid="open-nested-dialog"
            aria-label="open-nested"
          ></button>
        {/snippet}
        {#snippet sideChildren()}
          <Self
            scenario="mixed-modality"
            wrapTree={false}
            modal={true}
            controlledOpen={sideDialogOpen}
          >
            {#snippet renderContent({ close: closeNested })}
              <button
                onclick={closeNested}
                data-testid="close-nested-dialog"
                aria-label="close-nested"
              ></button>
            {/snippet}
          </Self>
        {/snippet}
      </Self>
    {/if}
  </FloatingTree>
{:else if scenario === 'non-focusable-ref' && wrapTree}
  <Self scenario="non-focusable-ref" wrapTree={false} nonFocusableWrapper>
    {#snippet renderContent({ close })}
      <button onclick={close} data-testid="close-dialog" aria-label="close-dialog"></button>
    {/snippet}
  </Self>
{:else}
  <FloatingNode id={nodeId}>
    {#if nonFocusableWrapper}
      <div data-testid="non-focusable-reference" bind:this={refEl} {...refProps}>
        <button data-testid="open-dialog" aria-label="open-dialog"></button>
      </div>
    {:else if triggerTestId}
      <button data-testid={triggerTestId} aria-label={triggerTestId} bind:this={refEl} {...refProps}
      ></button>
    {/if}
    <FloatingPortal>
      {#if open}
        <FloatingFocusManager context={rootStore} {modal}>
          <div bind:this={floatingEl} {...floatProps}>
            {@render renderContent?.({ close: () => (internalOpen = false) })}
          </div>
        </FloatingFocusManager>
      {/if}
    </FloatingPortal>
    {@render sideChildren?.()}
  </FloatingNode>
{/if}
