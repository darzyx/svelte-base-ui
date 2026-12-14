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
  import { useMenubarContext } from '../../menubar/MenubarContext.svelte.js';
  import { MenuStore } from '../store/MenuStore.svelte.js';
  import { setMenuRootContext, useMenuRootContext } from '../MenuContext.svelte.js';
  import type { MenuRootChangeEventDetails, MenuRootProps } from '../types.js';

  let {
    open = $bindable<boolean | undefined>(),
    defaultOpen = false,
    onOpenChange: onOpenChangeProp,
    onOpenChangeComplete,
    modal: modalProp,
    disabled: disabledProp = false,
    orientation = 'vertical',
    loopFocus = true,
    highlightItemOnHover = true,
    closeParentOnEsc = false,
    handle,
    triggerId = $bindable<string | null | undefined>(),
    defaultTriggerId = null,
    isSubmenu = false,
    isContextMenu = false,
    children,
  }: MenuRootProps<Payload> = $props();

  const generatedPopupId = $props.id();
  const parentMenu = useMenuRootContext(true);
  const menubar = useMenubarContext(true);
  const nested = untrack(() => isSubmenu && parentMenu !== null);
  const existingTree = useFloatingTree();

  const disabled = $derived(disabledProp || (menubar?.disabled ?? false));
  const modal = $derived(modalProp ?? (nested ? false : (menubar?.modal ?? true)));

  const openState = createControllableState<boolean>({
    prop: () => open,
    onPropWrite: (next) => {
      open = next;
    },
    defaultValue: () => defaultOpen,
    name: 'Menu',
    state: 'open',
  });

  const triggerIdState = createControllableState<string | null>({
    prop: () => triggerId,
    onPropWrite: (next) => {
      triggerId = next;
    },
    defaultValue: () => defaultTriggerId,
    name: 'Menu',
    state: 'triggerId',
  });

  let unmountLifecycle: ReturnType<typeof createUnmountAfterClose>;

  const store = new MenuStore<Payload>({
    open: () => openState.current,
    mounted: () => unmountLifecycle.mounted,
    transitionStatus: () => unmountLifecycle.transitionStatus,
    modal: () => modal,
    disabled: () => disabled,
    orientation: () => orientation,
    loopFocus: () => loopFocus,
    highlightItemOnHover: () => highlightItemOnHover,
    closeParentOnEsc: () => closeParentOnEsc,
    nested: () => nested,
    isContextMenu: () => isContextMenu,
    floatingId: () => generatedPopupId,
    rootId: () => (nested && parentMenu ? parentMenu.rootId : generatedPopupId),
    allowMouseUpTriggerRef: nested && parentMenu ? parentMenu.allowMouseUpTriggerRef : undefined,
    initialTriggerId: untrack(() => triggerIdState.current),
    onOpenChange(nextOpen: boolean, eventDetails: MenuRootChangeEventDetails) {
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

  $effect(() => () => {
    store.context.stickIfOpenTimeout.clear();
    store.openMethod = null;
  });

  $effect.pre(() => {
    if (!openState.current) {
      store.context.stickIfOpenTimeout.clear();
      if (store.openMethod !== null) {
        store.openMethod = null;
      }
    }
  });

  // Sync floating elements when mounted (handles keepMounted)
  $effect.pre(() => {
    if (!unmountLifecycle.mounted) return;
    if (store.positionerElement) {
      store.floatingRootContext.setFloatingElement(store.positionerElement);
    }
    if (store.activeTriggerElement) {
      store.floatingRootContext.setDomReferenceElement(store.activeTriggerElement);
    }
  });

  // Register with Menubar if inside one (top-level menu only)
  $effect.pre(() => {
    if (!menubar || nested) return undefined;
    return menubar.registerMenu({
      id: generatedPopupId,
      getTrigger: () => store.activeTriggerElement as HTMLElement | null,
      setOpen: (next) => {
        store.setOpen(next, createChangeEventDetails(REASONS.siblingOpen));
      },
      isOpen: () => openState.current,
      isDisabled: () => disabled || Boolean(store.activeTriggerElement?.hasAttribute('disabled') || store.activeTriggerElement?.getAttribute('aria-disabled') === 'true'),
    });
  });

  $effect.pre(() => {
    if (!menubar || nested) return;
    if (openState.current) {
      menubar.setActiveMenuId(generatedPopupId);
    } else if (menubar.activeMenuId === generatedPopupId) {
      menubar.setActiveMenuId(null);
    }
  });

  // Listen for tree-wide 'close' event (e.g. clicking an item in a nested submenu or cancelOpen)
  $effect(() => {
    const activeTree = existingTree ?? store.context.floatingTreeRoot;
    function onTreeClose(
      payload?: Event | { domEvent?: Event; reason?: typeof REASONS.itemPress | typeof REASONS.cancelOpen },
    ): void {
      if (openState.current) {
        const isPayloadObj = payload != null && typeof payload === 'object' && 'reason' in payload;
        const domEvent = isPayloadObj ? payload.domEvent : (payload as Event | undefined);
        const reason = isPayloadObj && payload.reason ? payload.reason : REASONS.itemPress;
        store.setOpen(
          false,
          createChangeEventDetails(
            reason,
            domEvent as MouseEvent | PointerEvent | KeyboardEvent | undefined,
          ),
        );
      }
    }
    activeTree.events.on('close', onTreeClose);
    return () => {
      activeTree.events.off('close', onTreeClose);
    };
  });

  $effect.pre(() => {
    const currentId = triggerIdState.current;
    if (currentId !== store.activeTriggerId) {
      store.setActiveTriggerById(currentId);
    }
  });

  $effect.pre(() => {
    const h = handle;
    if (!h) return undefined;
    return h.attachStore(store);
  });

  const dismiss = createDismiss(store.floatingRootContext, {
    enabled: () => !disabled,
    bubbles: () => ({
      escapeKey: closeParentOnEsc,
      outsidePress: true,
    }),
    outsidePressEvent: () => ({
      mouse: 'sloppy',
      touch: 'sloppy',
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

  setMenuRootContext(store);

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
