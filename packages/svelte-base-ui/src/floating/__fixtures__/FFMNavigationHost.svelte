<script lang="ts">
  import { mergeProps } from '../../merge-props/index.js';
  import {
    FloatingFocusManager,
    FloatingNode,
    FloatingPortal,
    FloatingRootStore,
    createDismiss,
    createFloating,
    createFloatingNodeId,
    createFocus,
    createHoverFloatingInteraction,
    createHoverReferenceInteraction,
    safePolygon,
  } from '../index.js';

  let open = $state(false);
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
    nodeId: () => nodeId,
    placement: () => 'right-start',
  });

  $effect(() => {
    rootStore.setReferenceElement(refEl);
    rootStore.setFloatingElement(floatingEl);
  });

  const hoverRef = createHoverReferenceInteraction(rootStore, {
    handleClose: () => safePolygon(),
    getTriggerElement: () => refEl,
  });
  createHoverFloatingInteraction(rootStore);
  const focus = createFocus(rootStore);
  const dismiss = createDismiss(rootStore);

  const refProps = $derived(
    mergeProps(hoverRef() ?? {}, focus().reference ?? {}, dismiss().reference ?? {}),
  );
  const floatProps = $derived(mergeProps(focus().floating ?? {}, dismiss().floating ?? {}));
</script>

<h1>Navigation</h1>
<div>
  <nav>
    <ul>
      <li><a href="#home">Home</a></li>
      <FloatingNode id={nodeId}>
        <li>
          <a href="#product" bind:this={refEl} {...refProps}>Product</a>
        </li>
        <FloatingPortal>
          {#if open}
            <FloatingFocusManager context={rootStore} modal={false} initialFocus={false}>
              <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
              <div
                data-testid="subnavigation"
                tabindex={-1}
                data-base-ui-focusable=""
                bind:this={floatingEl}
                {...floatProps}
              >
                <button type="button" onclick={() => (open = false)}>Close</button>
                <ul>
                  <li><a href="#1">Link 1</a></li>
                  <li><a href="#2">Link 2</a></li>
                  <li><a href="#3">Link 3</a></li>
                </ul>
              </div>
            </FloatingFocusManager>
          {/if}
        </FloatingPortal>
      </FloatingNode>
      <li><a href="#about">About</a></li>
    </ul>
  </nav>
</div>
