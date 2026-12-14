<script lang="ts" generics="Payload = unknown">
  import { untrack } from 'svelte';
  import { createControllableState } from '../../internals/createControllableState.svelte.js';
  import { createTransitionStatus } from '../../internals/createTransitionStatus.svelte.js';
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
  import {
    setPopoverRootContext,
    usePopoverRootContext,
  } from './PopoverRootContext.svelte.js';
  import type { PopoverRootChangeEventDetails, PopoverRootProps } from '../types.js';

  let {
    open = $bindable<boolean | undefined>(),
    defaultOpen = false,
    onOpenChange: onOpenChangeProp,
    onOpenChangeComplete,
    modal = false,
    disabled = false,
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

  const transition = createTransitionStatus(() => openState.current);

  const store = new PopoverStore<Payload>({
    open: () => openState.current,
    mounted: () => transition.mounted,
    transitionStatus: () => transition.transitionStatus,
    modal: () => modal,
    disabled: () => disabled,
    nested: () => nested,
    floatingId: () => generatedPopupId,
    initialTriggerId: untrack(() => triggerIdState.current),
    onOpenChange(nextOpen: boolean, eventDetails: PopoverRootChangeEventDetails) {
      onOpenChangeProp?.(nextOpen, eventDetails);
      if (eventDetails.isCanceled) {
        return;
      }
      openState.set(nextOpen);
    },
    onOpenChangeComplete(next) {
      onOpenChangeComplete?.(next);
    },
    onForceUnmount() {
      transition.setMounted(false);
    },
    onActiveTriggerChange(nextId) {
      triggerIdState.set(nextId);
    },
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

  // Shared dismiss interaction owned by root (works across trigger, popup, and FloatingTree)
  const dismiss = createDismiss(store.floatingRootContext, {
    enabled: () => !disabled,
    outsidePressEvent: () => ({
      mouse: 'sloppy',
      touch: 'intentional',
    }),
    bubbles: () => ({
      escapeKey: false,
      outsidePress: true,
    }),
    externalTree: existingTree ? undefined : store.context.floatingTreeRoot,
  });

  $effect.pre(() => {
    store.setFloatingInteractionProps(dismiss().floating ?? {});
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
    transition.setMounted(false);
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
