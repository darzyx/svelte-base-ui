<script lang="ts" generics="Payload = unknown">
  import { untrack } from 'svelte';
  import { createControllableState } from '../../internals/createControllableState.svelte.js';
  import { createUnmountAfterClose } from '../../internals/createUnmountAfterClose.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import {
    createDismiss,
    createFloatingNodeId,
    FloatingNode,
    FloatingTree,
    useFloatingTree,
  } from '../../floating/index.js';
  import { PopoverStore } from '../store/PopoverStore.svelte.js';
  import { setPopoverRootContext, usePopoverRootContext } from './PopoverRootContext.svelte.js';
  import type { PopoverRootChangeEventDetails, PopoverRootProps } from '../types.js';

  let {
    open = $bindable<boolean | undefined>(),
    defaultOpen = false,
    onOpenChange: onOpenChangeProp,
    onOpenChangeComplete,
    modal = false,
    handle,
    triggerId = $bindable<string | null | undefined>(),
    defaultTriggerId = null,
    children,
  }: PopoverRootProps<Payload> = $props();

  const generatedPopupId = $props.id();
  const parentPopover = usePopoverRootContext(true);
  const nested = parentPopover !== null;
  const existingTree = useFloatingTree();

  const openState = createControllableState<boolean>({
    prop: () => open,
    onPropWrite: (next) => {
      open = next;
    },
    defaultValue: () => defaultOpen,
    name: 'Popover',
    state: 'open',
  });

  const triggerIdState = createControllableState<string | null>({
    prop: () => triggerId,
    onPropWrite: (next) => {
      triggerId = next;
    },
    defaultValue: () => defaultTriggerId,
    name: 'Popover',
    state: 'triggerId',
  });

  let unmountLifecycle: ReturnType<typeof createUnmountAfterClose>;

  const store = new PopoverStore<Payload>({
    open: () => openState.current,
    mounted: () => unmountLifecycle.mounted,
    transitionStatus: () => unmountLifecycle.transitionStatus,
    modal: () => modal,
    nested: () => nested,
    floatingId: () => generatedPopupId,
    initialTriggerId: untrack(() => triggerIdState.current),
    onOpenChange(nextOpen: boolean, eventDetails: PopoverRootChangeEventDetails) {
      onOpenChangeProp?.(nextOpen, eventDetails);
    },
    commitOpen(nextOpen: boolean) {
      openState.set(nextOpen);
    },
    onOpenChangeComplete(next) {
      onOpenChangeComplete?.(next);
    },
    onForceUnmount() {
      unmountLifecycle.forceUnmount();
    },
    onActiveTriggerChange(nextId) {
      triggerIdState.set(nextId);
    },
  });

  unmountLifecycle = createUnmountAfterClose({
    open: () => openState.current,
    getElement: () => store.popupElement,
    preventUnmountOnClose: () => store.preventUnmountingOnClose,
    setPreventUnmountOnClose: (val) => store.setPreventUnmountingOnClose(val),
    onUnmount() {
      store.clearAfterUnmount();
      onOpenChangeComplete?.(false);
    },
  });

  // Dispose patient-click timeout and clear openMethod when closed
  $effect(() => {
    return () => {
      store.context.stickIfOpenTimeout.clear();
      store.openMethod = null;
    };
  });

  $effect.pre(() => {
    store.applyOpenProp(openState.isControlled ? open : undefined);
  });

  $effect.pre(() => {
    if (!openState.current) {
      store.context.stickIfOpenTimeout.clear();
      if (store.openMethod !== null) {
        store.openMethod = null;
      }
    }
  });

  // Keep floatingRootContext elements synced whenever mounted (crucial for keepMounted)
  $effect.pre(() => {
    if (!unmountLifecycle.mounted) {
      return;
    }
    if (store.positionerElement) {
      store.floatingRootContext.setFloatingElement(store.positionerElement);
    }
    if (store.activeTriggerElement) {
      store.floatingRootContext.setDomReferenceElement(store.activeTriggerElement);
    }
  });

  // Sync controlled triggerId -> store
  $effect.pre(() => {
    const currentId = triggerIdState.current;
    if (currentId !== store.activeTriggerId) {
      store.setActiveTriggerById(currentId);
    }
  });

  // Attach to external Popover.Handle if provided
  $effect.pre(() => {
    const h = handle;
    if (!h) {
      return undefined;
    }
    return h.attachStore(store);
  });

  // Shared dismiss interaction owned by root (matches upstream outsidePressEvent settings)
  const dismiss = createDismiss(store.floatingRootContext, {
    outsidePressEvent: () => ({
      mouse: modal === 'trap-focus' ? 'sloppy' : 'intentional',
      touch: 'sloppy',
    }),
    bubbles: () => ({
      escapeKey: false,
      outsidePress: true,
    }),
    externalTree: existingTree ? undefined : store.context.floatingTreeRoot,
  });

  $effect.pre(() => {
    const d = dismiss();
    store.setFloatingInteractionProps(d.floating ?? {});
    store.setTriggerInteractionProps(d.reference ?? {});
  });

  const nodeId = createFloatingNodeId(
    `${generatedPopupId}-node`,
    existingTree ? undefined : store.context.floatingTreeRoot,
  );

  setPopoverRootContext(store);

  export function close(): void {
    store.setOpen(false, createChangeEventDetails(REASONS.imperativeAction));
  }

  export function unmount(): void {
    unmountLifecycle.forceUnmount();
  }
</script>

{#if existingTree}
  <FloatingNode id={nodeId}>
    {@render children?.({ payload: store.payload })}
  </FloatingNode>
{:else}
  <FloatingTree externalTree={store.context.floatingTreeRoot}>
    <FloatingNode id={nodeId}>
      {@render children?.({ payload: store.payload })}
    </FloatingNode>
  </FloatingTree>
{/if}
