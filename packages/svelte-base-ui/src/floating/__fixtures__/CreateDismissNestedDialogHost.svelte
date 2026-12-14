<script lang="ts">
  import type { Snippet } from 'svelte';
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
  import { mergeProps } from '../../merge-props/index.js';
  import Self from './CreateDismissNestedDialogHost.svelte';

  interface Props {
    kind?: 'tree-dialog' | 'portal-dialog' | 'nested-popover' | 'portal-button';
    testId?: string;
    id?: string;
    bubbles?: boolean | { escapeKey?: boolean; outsidePress?: boolean };
    modal?: boolean | null;
    portalContainer?: HTMLElement | null;
    triggerText?: string;
    wrapTree?: boolean;
    children?: Snippet;
  }

  let {
    kind = 'tree-dialog',
    testId,
    id,
    bubbles,
    modal,
    portalContainer,
    triggerText,
    wrapTree = true,
    children,
  }: Props = $props();

  const parentId = useFloatingParentNodeId();
  const needsTree = $derived(
    (kind === 'tree-dialog' || kind === 'portal-dialog') && wrapTree && parentId == null,
  );

  let open = $state(true);
  $effect.pre(() => {
    if (kind === 'portal-button') {
      open = false;
    }
  });

  const uid = $props.id();
  const nodeId = createFloatingNodeId(uid);
  let refEl = $state.raw<HTMLElement | null>(null);
  let floatingEl = $state.raw<HTMLElement | null>(null);

  const rootStore = new FloatingRootStore({
    open: () => open,
    onOpenChange(next) {
      open = next;
    },
  });

  createFloating({
    rootContext: rootStore,
    nodeId: () => (kind === 'tree-dialog' || kind === 'portal-dialog' ? nodeId : undefined),
  });

  $effect(() => {
    rootStore.setReferenceElement(refEl);
    rootStore.setFloatingElement(floatingEl);
  });

  const click = createClick(rootStore, {
    enabled: () => kind === 'portal-button',
  });
  const dismiss = createDismiss(rootStore, {
    bubbles: () => bubbles,
  });

  const referenceProps = $derived(
    kind === 'portal-button'
      ? mergeProps(click().reference ?? {}, dismiss().reference ?? {})
      : (dismiss().reference ?? {}),
  );
  const floatingProps = $derived(
    kind === 'portal-button'
      ? mergeProps(click().floating ?? {}, dismiss().floating ?? {})
      : (dismiss().floating ?? {}),
  );
</script>

{#if needsTree}
  <FloatingTree>
    <Self {kind} {testId} {id} {bubbles} {modal} {portalContainer} {triggerText} wrapTree={false}>
      {@render children?.()}
    </Self>
  </FloatingTree>
{:else if kind === 'tree-dialog'}
  <FloatingNode id={nodeId}>
    <button bind:this={refEl} {...referenceProps}></button>
    {#if open}
      <FloatingFocusManager context={rootStore}>
        <div bind:this={floatingEl} {...floatingProps} data-testid={testId}>
          {@render children?.()}
        </div>
      </FloatingFocusManager>
    {/if}
  </FloatingNode>
{:else if kind === 'portal-dialog'}
  <FloatingNode id={nodeId}>
    <button bind:this={refEl} {...referenceProps}></button>
    {#if open}
      <FloatingPortal>
        <FloatingFocusManager context={rootStore}>
          <div bind:this={floatingEl} {...floatingProps}>
            <span>{id}</span>
            {@render children?.()}
          </div>
        </FloatingFocusManager>
      </FloatingPortal>
    {/if}
  </FloatingNode>
{:else if kind === 'nested-popover'}
  <button bind:this={refEl} {...referenceProps}></button>
  {#if open}
    {#if modal == null}
      <div role="dialog" data-testid={id} bind:this={floatingEl} {...floatingProps}>
        {@render children?.()}
      </div>
    {:else}
      <FloatingFocusManager context={rootStore} {modal}>
        <div role="dialog" data-testid={id} bind:this={floatingEl} {...floatingProps}>
          {@render children?.()}
        </div>
      </FloatingFocusManager>
    {/if}
  {/if}
{:else}
  <button bind:this={refEl} {...referenceProps}>
    {triggerText}
  </button>
  {#if open}
    <FloatingPortal container={portalContainer}>
      <FloatingFocusManager context={rootStore} modal={false}>
        <div bind:this={floatingEl} {...floatingProps}>
          {@render children?.()}
        </div>
      </FloatingFocusManager>
    </FloatingPortal>
  {/if}
{/if}
