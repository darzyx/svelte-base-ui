<script lang="ts" generics="Payload = unknown">
  import { untrack } from 'svelte';
  import { isHTMLElement } from '@floating-ui/utils/dom';
  import { createAnimationsFinished } from '../../internals/createAnimationsFinished.svelte.js';
  import { createControllableState } from '../../internals/createControllableState.svelte.js';
  import { createUnmountAfterClose } from '../../internals/createUnmountAfterClose.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { isDev } from '../../utils/env.js';
  import { ownerDocument } from '../../utils/owner.js';
  import {
    activeElement,
    contains,
    createDismiss,
    createFloatingNodeId,
    FloatingNode,
    FloatingTree,
    stopEvent,
    useFloatingTree,
  } from '../../floating/index.js';
  import { Timeout } from '../../utils/timeout.svelte.js';
  import { useDirection } from '../../direction-provider/index.js';
  import { useMenubarContext } from '../../menubar/MenubarContext.svelte.js';
  import { MenuStore } from '../store/MenuStore.svelte.js';
  import {
    setMenuRootContext,
    setMenuSubmenuRootContext,
    useMenuRootContext,
  } from '../MenuContext.svelte.js';
  import {
    MenuFilterRuntime,
    setMenuFilterProviderContext,
    setMenuFilterRuntime,
    useMenuFilterProviderContext,
    useMenuFilterRuntime,
  } from '../filter/MenuFilterState.svelte.js';
  import {
    isCrossOrientationCloseKey,
    isCrossOrientationOpenKey,
    isMainOrientationKey,
    moveHighlightFrom,
  } from '../filter/moveHighlightFrom.js';
  import { isKeyboardOpen } from '../../utils/isKeyboardOpen.js';
  import { refocusOwner } from '../filter/refocusOwner.js';
  import type {
    MenuRootChangeEventDetails,
    MenuRootHighlightEventDetails,
    MenuRootProps,
  } from '../types.js';

  let {
    open = $bindable<boolean | undefined>(),
    defaultOpen = false,
    onOpenChange: onOpenChangeProp,
    onOpenChangeComplete,
    onItemHighlighted: onItemHighlightedProp,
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
  const direction = useDirection();
  const nested = untrack(() => isSubmenu && parentMenu !== null);
  const existingTree = untrack(() => isSubmenu) ? useFloatingTree() : null;

  // Consume any enclosing <Menu.FilterProvider> and reset it for descendants so plain
  // nested menus or submenus stay plain unless wrapped in their own <Menu.FilterProvider>.
  const filterProvider = useMenuFilterProviderContext();
  setMenuFilterProviderContext(null);
  const parentFilterRuntime = useMenuFilterRuntime(true);
  const isFilterable = filterProvider !== null;

  const disabled = $derived(
    disabledProp ||
      (menubar?.disabled ?? false) ||
      (nested && parentMenu ? parentMenu.disabled : false),
  );
  const modal = $derived(modalProp ?? (nested ? false : (menubar?.modal ?? true)));

  if (isDev()) {
    $effect.pre(() => {
      if (typeof process !== 'undefined' && process.env?.NODE_ENV === 'production') {
        return;
      }
      if ((nested || menubar) && modalProp !== undefined) {
        console.warn(
          'Base UI: The `modal` prop is not supported on nested menus. It will be ignored.',
        );
      }
    });
  }

  const animateInitialOpen = untrack(
    () => Boolean(open ?? defaultOpen) && parentMenu?.transitionStatus === 'starting',
  );
  const seededInstantType = animateInitialOpen ? untrack(() => parentMenu?.instantType) : undefined;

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

  // Track parent focus/trigger reference for filterable submenus
  type ParentReference = { reference: HTMLElement; trigger: HTMLElement };
  let parentReference: ParentReference | null = null;

  function handleSubmenuEnter(trigger: HTMLElement, event: KeyboardEvent | undefined): void {
    if (!parentMenu) return;
    const focusedElement = parentMenu.virtualFocus
      ? parentMenu.virtualFocusElement
      : activeElement(ownerDocument(trigger));

    if (isHTMLElement(focusedElement)) {
      parentReference = { reference: focusedElement, trigger };
      parentMenu.setHighlightedElement(
        null,
        false,
        false,
        event ? REASONS.keyboard : REASONS.none,
        event,
      );
    }
  }

  function highlightParentTrigger(trigger: HTMLElement, event: KeyboardEvent): void {
    if (!parentMenu) return;
    parentMenu.setHighlightedElement(trigger, false, false, REASONS.keyboard, event);
  }

  function handleSubmenuExit(event: KeyboardEvent): void {
    if (!parentReference) return;
    parentReference.reference.focus({ preventScroll: true });
    highlightParentTrigger(parentReference.trigger, event);
  }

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
    parentMenu: nested ? parentMenu : null,
    initialMenubar: menubar,
    isContextMenu: () => isContextMenu,
    floatingId: () => generatedPopupId,
    rootId: () => (nested && parentMenu ? parentMenu.rootId : generatedPopupId),
    allowMouseUpTriggerRef: nested && parentMenu ? parentMenu.allowMouseUpTriggerRef : undefined,
    initialTriggerId: untrack(() => triggerIdState.current),
    initialInstantType: seededInstantType,
    virtualFocus: () => isFilterable,
    allowEscape: () => (isFilterable ? !filterProvider!.autoHighlight : false),
    resetOnPointerLeave: () => (isFilterable ? filterProvider!.autoHighlight !== 'always' : true),
    floatingTreeRoot: existingTree ?? undefined,
    onOpenChange(nextOpen: boolean, eventDetails: MenuRootChangeEventDetails) {
      onOpenChangeProp?.(nextOpen, eventDetails);
      if (eventDetails.isCanceled || !nested || !isFilterable || !parentMenu) {
        return;
      }

      if (!nextOpen) {
        if (eventDetails.reason === REASONS.escapeKey && isHTMLElement(eventDetails.trigger)) {
          highlightParentTrigger(eventDetails.trigger, eventDetails.event as KeyboardEvent);
          parentReference = {
            reference: parentMenu.virtualFocus
              ? (parentMenu.virtualFocusElement ?? eventDetails.trigger)
              : eventDetails.trigger,
            trigger: eventDetails.trigger,
          };
        }
        return;
      }

      parentReference = null;
      if (
        isHTMLElement(eventDetails.trigger) &&
        isKeyboardOpen(eventDetails.reason, eventDetails.event)
      ) {
        handleSubmenuEnter(
          eventDetails.trigger,
          eventDetails.reason === REASONS.listNavigation
            ? (eventDetails.event as KeyboardEvent)
            : undefined,
        );
      }
    },
    commitOpen(nextOpen: boolean) {
      openState.set(nextOpen);
    },
    onOpenChangeComplete(next) {
      onOpenChangeComplete?.(next);
    },
    onItemHighlighted(item: HTMLElement | undefined, eventDetails: MenuRootHighlightEventDetails) {
      onItemHighlightedProp?.(item, eventDetails);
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
    animateInitialOpen,
    onUnmount() {
      store.clearAfterUnmount();
      onOpenChangeComplete?.(false);
    },
  });

  // Create filter runtime only when wrapped directly in <Menu.FilterProvider>
  if (filterProvider) {
    const runtime = new MenuFilterRuntime(
      store,
      filterProvider,
      parentFilterRuntime,
      `${generatedPopupId}-list`,
    );
    setMenuFilterRuntime(runtime);
  }

  // Provide submenu root context (enhanced with filterable submenu navigation when applicable)
  if (untrack(() => isSubmenu)) {
    if (isFilterable && parentMenu) {
      function handleReturnFocus(): HTMLElement | null {
        const ownTrigger = store.context.triggerElements.elements().next().value;
        return (
          parentReference?.reference ??
          (parentMenu!.virtualFocus ? parentMenu!.virtualFocusElement : null) ??
          (isHTMLElement(ownTrigger) ? ownTrigger : null)
        );
      }

      // Return focus on unmount if a hover close stranded focus on body
      let wasMounted = false;
      $effect.pre(() => {
        const mounted = unmountLifecycle.mounted;
        const prev = wasMounted;
        wasMounted = mounted;
        if (mounted || !prev) return;
        const returnElement = handleReturnFocus();
        if (!returnElement || !parentMenu!.open) return;
        const doc = ownerDocument(returnElement);
        const activeEl = activeElement(doc);
        if (activeEl === doc.body || contains(store.popupElement, activeEl)) {
          returnElement.focus({ preventScroll: true });
        }
      });

      function moveInParent(from: HTMLElement, event: KeyboardEvent): HTMLElement | undefined {
        const item = moveHighlightFrom(parentMenu!, from, event, {
          orientation: parentMenu!.orientation,
          rtl: direction.current === 'rtl',
          loopFocus: parentMenu!.loopFocus,
          allowEscape: parentMenu!.virtualFocus && parentMenu!.allowEscape,
        });
        if (!parentMenu!.virtualFocus) {
          item?.focus({ preventScroll: true });
        }
        return item;
      }

      function closeFilterSubmenu(event: KeyboardEvent): void {
        if (!store.open) return;
        stopEvent(event);
        const trigger = store.activeTriggerElement;
        const eventDetails = createChangeEventDetails(REASONS.listNavigation, event);
        store.setOpen(false, eventDetails);

        if (!eventDetails.isCanceled) {
          handleSubmenuExit(event);
        }

        const returnElement =
          parentReference?.reference ??
          (parentMenu!.virtualFocus ? parentMenu!.virtualFocusElement : null) ??
          store.activeTriggerElement;
        if (
          !store.open &&
          isHTMLElement(returnElement) &&
          activeElement(ownerDocument(returnElement)) !== returnElement
        ) {
          if (parentMenu!.virtualFocus && returnElement === parentMenu!.virtualFocusElement) {
            refocusOwner(returnElement);
          } else {
            returnElement.focus();
          }
        }

        if (
          !store.open &&
          isHTMLElement(trigger) &&
          isMainOrientationKey(event.key, parentMenu!.orientation)
        ) {
          const moved = moveInParent(trigger, event);
          if (moved) {
            parentReference = {
              reference: parentMenu!.virtualFocus
                ? (parentMenu!.virtualFocusElement ?? moved)
                : moved,
              trigger: moved,
            };
          }
        }
      }

      function onTriggerKeyDown(event: KeyboardEvent): void {
        const currentTarget = event.currentTarget as HTMLElement | null;
        if (isMainOrientationKey(event.key, parentMenu!.orientation)) {
          if (currentTarget) {
            moveInParent(currentTarget, event);
          }
          (event as { preventBaseUIHandler?: () => void }).preventBaseUIHandler?.();
          stopEvent(event);
          return;
        }

        const isRtl = direction.current === 'rtl';
        const isCloseKey = isCrossOrientationCloseKey(event.key, orientation, isRtl);
        if (store.open && isCloseKey) {
          closeFilterSubmenu(event);
          return;
        }

        const isOpenKey = isCrossOrientationOpenKey(event.key, parentMenu!.orientation, isRtl);
        if (!isOpenKey) {
          return;
        }

        stopEvent(event);

        if (store.open) {
          if (currentTarget) {
            handleSubmenuEnter(currentTarget, event);
          }
          store.virtualFocusElement?.focus({ preventScroll: true });
          return;
        }

        store.setOpenHighlightTarget('first');
        store.setOpen(
          true,
          createChangeEventDetails(REASONS.listNavigation, event, currentTarget ?? undefined),
        );
      }

      function onPopupKeyDown(event: KeyboardEvent): void {
        if (event.which === 229) return;
        if (isCrossOrientationCloseKey(event.key, orientation, direction.current === 'rtl')) {
          closeFilterSubmenu(event);
        }
      }

      setMenuSubmenuRootContext({
        isSubmenuRoot: true,
        getReturnElement: handleReturnFocus,
        onTriggerKeyDown,
        onPopupKeyDown,
      });
    } else {
      setMenuSubmenuRootContext({ isSubmenuRoot: true });
    }
  }

  // Plain submenu inside a filterable parent: return focus & highlight to parent input on close
  if (nested && !isFilterable && parentMenu?.virtualFocus) {
    let wasOpen = untrack(() => openState.current);
    $effect.pre(() => {
      const currentOpen = openState.current;
      const prevOpen = wasOpen;
      wasOpen = currentOpen;
      if (prevOpen && !currentOpen) {
        const trigger = store.activeTriggerElement;
        const reason = store.openChangeReason;
        const popupEl = store.popupElement;
        queueMicrotask(() => {
          const focusOwner = parentMenu.virtualFocusElement;
          if (store.open || !parentMenu.open || !focusOwner) {
            return;
          }
          if (contains(popupEl, activeElement(ownerDocument(focusOwner)))) {
            refocusOwner(focusOwner);
          }
          if (
            (reason === REASONS.listNavigation || reason === REASONS.escapeKey) &&
            parentMenu.highlightedElement == null &&
            isHTMLElement(trigger)
          ) {
            parentMenu.setHighlightedElement(trigger, false, false, REASONS.none);
          }
        });
      }
    });
  }

  const runOnceEnterAnimationsFinish = createAnimationsFinished(
    () => store.popupElement,
    () => openState.current,
  );

  $effect(() => {
    if (seededInstantType === undefined) {
      return undefined;
    }

    const clearSeededInstantType = () => {
      if (store.rawInstantType === seededInstantType) {
        store.setInstantType(undefined);
      }
    };

    if (!openState.current) {
      clearSeededInstantType();
      return undefined;
    }

    if (unmountLifecycle.transitionStatus !== undefined) {
      return undefined;
    }

    if (store.popupElement == null) {
      clearSeededInstantType();
      return undefined;
    }

    const abortController = new AbortController();
    runOnceEnterAnimationsFinish(clearSeededInstantType, abortController.signal);
    return () => {
      abortController.abort();
    };
  });

  let allowOutsidePressDismissal = untrack(() => !isContextMenu);
  const allowOutsidePressDismissalTimeout = new Timeout();

  $effect(() => () => {
    store.dispose();
    allowOutsidePressDismissalTimeout.clear();
    store.openMethod = null;
  });

  $effect(() => {
    if (!openState.current) {
      store.openEvent = null;
    }
    if (!isContextMenu || nested) {
      return;
    }
    if (!openState.current) {
      allowOutsidePressDismissalTimeout.clear();
      allowOutsidePressDismissal = false;
      return;
    }
    allowOutsidePressDismissalTimeout.start(500, () => {
      allowOutsidePressDismissal = true;
    });
  });

  $effect.pre(() => {
    if (open === false) {
      store.clearRequestedOpen();
    }
  });

  $effect.pre(() => {
    if (!openState.current) {
      untrack(() => {
        store.context.stickIfOpenTimeout.clear();
        if (store.openMethod !== null) {
          store.openMethod = null;
        }
      });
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

  // Register root menu with Menubar (for triggerless menus inside Menubar)
  $effect.pre(() => {
    if (!menubar || nested) return undefined;
    return menubar.registerRootMenu({
      id: generatedPopupId,
      isOpen: () => openState.current,
    });
  });

  // Register submenu with parent menu so opening closes sibling submenus
  $effect.pre(() => {
    if (!nested || !parentMenu) return undefined;
    return parentMenu.registerSubmenu(store);
  });

  // Close submenu automatically when its parent menu closes
  $effect(() => {
    if (!nested || !parentMenu) return;
    if (!parentMenu.open && openState.current) {
      const reason = parentMenu.openChangeReason ?? REASONS.siblingOpen;
      store.setOpen(false, createChangeEventDetails(reason));
    }
  });

  // Listen for tree-wide 'close' event (e.g. clicking an item in a nested submenu or cancelOpen)
  $effect(() => {
    const activeTree = existingTree ?? store.context.floatingTreeRoot;
    function onTreeClose(
      payload?:
        Event | { domEvent?: Event; reason?: typeof REASONS.itemPress | typeof REASONS.cancelOpen },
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
      escapeKey: closeParentOnEsc && nested,
      outsidePress: true,
    }),
    outsidePress: () => () => {
      if (!isContextMenu || nested || store.openEvent?.type === 'contextmenu') {
        return true;
      }
      return allowOutsidePressDismissal;
    },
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
