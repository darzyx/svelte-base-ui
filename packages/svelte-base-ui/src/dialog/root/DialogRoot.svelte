<script lang="ts" generics="Payload = unknown">
  import { untrack } from 'svelte';
  import { isElement } from '@floating-ui/utils/dom';
  import { createControllableState } from '../../internals/createControllableState.svelte.js';
  import { createUnmountAfterClose } from '../../internals/createUnmountAfterClose.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { createScrollLock } from '../../utils/scrollLock.svelte.js';
  import {
    contains,
    createDismiss,
    createFloatingNodeId,
    FloatingNode,
    FloatingTree,
    getTarget,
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
    isDrawer = false,
    handle,
    triggerId = $bindable<string | null | undefined>(),
    defaultTriggerId = null,
    children,
  }: DialogRootProps<Payload> = $props();

  const generatedPopupId = $props.id();
  const parentDialog = useDialogRootContext(true);
  const nested = parentDialog !== null;
  const existingTree = useFloatingTree();
  // Only join a parent FloatingTree when nested inside a non-dialog floating element (e.g. Menu).
  // Dialog-to-dialog topmost ordering is managed via `isTopmost` / `onNestedDialogOpen` so that
  // a handle-backed dialog opened over a descendant dialog that was already open stays topmost.
  const joinExistingTree = existingTree !== null && parentDialog === null;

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
    parentStore: parentDialog,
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

  let prevOpen = untrack(() => openState.current);
  $effect.pre(() => {
    const currentOpen = openState.current;
    if (!prevOpen && currentOpen) {
      store.notifyOpenSessionStart();
    }
    prevOpen = currentOpen;
  });

  $effect.pre(() => {
    if (open === false) {
      store.resetLastRequestedOpen();
    }
  });

  $effect.pre(() => {
    if (!openState.current && store.openMethod !== null) {
      store.openMethod = null;
    }
  });

  // Reset nested counts once this dialog is closed and unmounted
  $effect.pre(() => {
    if (!openState.current && !unmountLifecycle.mounted) {
      store.resetNestedCounts();
    }
  });

  // Propagate open nested dialog/drawer counts to parent dialog (including multi-level nesting)
  $effect.pre(() => {
    if (!openState.current) {
      return undefined;
    }
    const parentCallback = parentDialog?.context.onNestedDialogOpen;
    if (!parentCallback) {
      return undefined;
    }
    const ownDialogs = store.nestedOpenDialogCount;
    const ownDrawers = store.nestedOpenDrawerCount;
    parentCallback(ownDialogs + 1, ownDrawers + (isDrawer ? 1 : 0));
    return () => {
      parentCallback(0, 0);
    };
  });

  // Lock page scroll while modal === true (ref-counted by SCROLL_LOCKER)
  createScrollLock(
    () => openState.current && modal === true,
    () => store.popupElement,
  );

  // Sync controlled triggerId prop
  $effect.pre(() => {
    const currentId = triggerIdState.current;
    if (currentId !== untrack(() => store.activeTriggerId)) {
      store.setActiveTriggerById(currentId);
    }
  });

  // Reconcile implicit lone trigger & clear openedWithoutTrigger once closed
  $effect.pre(() => {
    void openState.current;
    void store.triggerCount;
    void store.activeTriggerId;
    void store.activeTriggerElement;
    store.reconcileImplicitActiveTrigger();
  });

  $effect.pre(() => {
    const h = handle;
    if (!h) {
      return undefined;
    }
    return h.attachStore(store);
  });

  const dismiss = createDismiss(store.floatingRootContext, {
    outsidePressEvent: () => () => {
      if (store.internalBackdropElement || store.backdropElement) {
        return 'intentional';
      }
      return {
        mouse: modal === 'trap-focus' ? 'sloppy' : 'intentional',
        touch: 'sloppy',
      };
    },
    outsidePress: () => (event: MouseEvent | TouchEvent) => {
      if (!store.outsidePressEnabled) {
        return false;
      }

      if ('button' in event && event.button !== 0) {
        return false;
      }

      if ('touches' in event) {
        if (event.type === 'touchend') {
          if (event.changedTouches.length !== 1 || event.touches.length !== 0) {
            return false;
          }
        } else if (event.touches.length !== 1) {
          return false;
        }
      }

      const target = getTarget(event) as Element | null;
      if (store.isTopmost && !disablePointerDismissal && role !== 'alertdialog') {
        if (modal) {
          const internalBackdrop = store.internalBackdropElement;
          const backdrop = store.backdropElement;
          return internalBackdrop || backdrop
            ? internalBackdrop === target ||
                backdrop === target ||
                // `target` can be the document, which contains the popup but isn't an element.
                (contains(target, store.popupElement) &&
                  !(isElement(target) && target.hasAttribute('data-base-ui-portal')))
            : true;
        }
        return true;
      }
      return false;
    },
    escapeKey: () => store.isTopmost,
    bubbles: () => ({
      escapeKey: false,
      outsidePress: false,
    }),
    externalTree: joinExistingTree ? undefined : store.context.floatingTreeRoot,
  });

  $effect.pre(() => {
    const d = dismiss();
    store.setFloatingInteractionProps(d.floating ?? {});
    store.setTriggerInteractionProps(d.reference ?? {});
  });

  const nodeId = createFloatingNodeId(
    `${generatedPopupId}-node`,
    joinExistingTree ? undefined : store.context.floatingTreeRoot,
  );

  // Register node context directly so FloatingTree nesting works even without a Positioner
  $effect.pre(() => {
    const tree = joinExistingTree ? existingTree! : store.context.floatingTreeRoot;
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

{#if joinExistingTree}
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
