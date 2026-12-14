<script lang="ts" generics="Payload = unknown">
  import { untrack } from 'svelte';
  import { createControllableState } from '../../internals/createControllableState.svelte.js';
  import { createUnmountAfterClose } from '../../internals/createUnmountAfterClose.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { createScrollLock } from '../../utils/scrollLock.svelte.js';
  import {
    createDismiss,
    createFloatingNodeId,
    FloatingNode,
    FloatingTree,
    useFloatingTree,
  } from '../../floating/index.js';
  import { DialogStore } from '../store/DialogStore.svelte.js';
  import { setDialogRootContext, useDialogRootContext } from './DialogRootContext.svelte.js';
  import type { DialogRootChangeEventDetails, DialogRootProps } from '../types.js';

  let {
    open = $bindable<boolean | undefined>(),
    defaultOpen = false,
    onOpenChange: onOpenChangeProp,
    onOpenChangeComplete,
    modal = true,
    disablePointerDismissal = false,
    role = 'dialog',
    handle,
    triggerId = $bindable<string | null | undefined>(),
    defaultTriggerId = null,
    children,
  }: DialogRootProps<Payload> = $props();

  const generatedPopupId = $props.id();
  const parentDialog = useDialogRootContext(true);
  const nested = parentDialog !== null;
  const existingTree = useFloatingTree();

  const componentName = untrack(() => (role === 'alertdialog' ? 'AlertDialog' : 'Dialog'));

  const openState = createControllableState<boolean>({
    prop: () => open,
    onPropWrite: (next) => {
      open = next;
    },
    defaultValue: () => defaultOpen,
    name: componentName,
    state: 'open',
  });

  const triggerIdState = createControllableState<string | null>({
    prop: () => triggerId,
    onPropWrite: (next) => {
      triggerId = next;
    },
    defaultValue: () => defaultTriggerId,
    name: componentName,
    state: 'triggerId',
  });

  let unmountLifecycle: ReturnType<typeof createUnmountAfterClose>;

  const store = new DialogStore<Payload>({
    open: () => openState.current,
    mounted: () => unmountLifecycle.mounted,
    transitionStatus: () => unmountLifecycle.transitionStatus,
    modal: () => modal,
    disablePointerDismissal: () => disablePointerDismissal,
    role: () => role,
    nested: () => nested,
    floatingId: () => generatedPopupId,
    initialTriggerId: untrack(() => triggerIdState.current),
    onOpenChange(nextOpen: boolean, eventDetails: DialogRootChangeEventDetails) {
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

  $effect.pre(() => {
    if (!openState.current && store.openMethod !== null) {
      store.openMethod = null;
    }
  });

  // Notify parent dialog when a nested dialog opens or closes
  $effect.pre(() => {
    if (!parentDialog || !openState.current) {
      return undefined;
    }
    parentDialog.incrementNestedOpenCount(1);
    return () => {
      parentDialog.incrementNestedOpenCount(-1);
    };
  });

  // Outermost modal dialog locks page scroll
  createScrollLock(
    () => openState.current && modal === true && !nested,
    () => store.popupElement,
  );

  $effect.pre(() => {
    const currentId = triggerIdState.current;
    if (currentId !== store.activeTriggerId) {
      store.setActiveTriggerById(currentId);
    }
  });

  $effect.pre(() => {
    const h = handle;
    if (!h) {
      return undefined;
    }
    return h.attachStore(store);
  });

  const dismiss = createDismiss(store.floatingRootContext, {
    outsidePressEvent: () => 'intentional',
    outsidePress: () => !disablePointerDismissal && role !== 'alertdialog',
    escapeKey: () => true,
    bubbles: () => ({
      escapeKey: false,
      outsidePress: false,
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

  // Register node context directly so FloatingTree nesting works even without a Positioner
  $effect.pre(() => {
    const tree = existingTree ?? store.context.floatingTreeRoot;
    const node = tree.nodes.find((n) => n.id === nodeId);
    const ctx = {
      x: 0,
      y: 0,
      placement: 'bottom' as const,
      strategy: 'fixed' as const,
      middlewareData: {},
      isPositioned: true,
      get open() {
        return openState.current;
      },
      floatingId: generatedPopupId,
      nodeId,
      events: store.floatingRootContext.context.events,
      dataRef: store.floatingRootContext.context.dataRef,
      elements: {
        get reference() {
          return store.floatingRootContext.referenceElement;
        },
        get floating() {
          return store.floatingRootContext.floatingElement;
        },
        get domReference() {
          return store.floatingRootContext.domReferenceElement;
        },
      },
      onOpenChange: store.floatingRootContext.setOpen,
      update() {},
    };
    store.floatingRootContext.context.dataRef.current.floatingContext = ctx;
    if (node) {
      node.context = ctx;
    }
  });

  setDialogRootContext(store);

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
