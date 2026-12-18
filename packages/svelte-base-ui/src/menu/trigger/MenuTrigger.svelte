<script lang="ts" generics="Payload = unknown">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/index.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import {
    CLICK_TRIGGER_IDENTIFIER,
    contains,
    createClick,
    createFocus,
    createHoverReferenceInteraction,
    FocusGuard,
    getTarget,
    isVirtualPointerEvent,
    safePolygon,
    useFloatingTree,
  } from '../../floating/index.js';
  import type { BaseUIEvent } from '../../types/index.js';
  import { Timeout } from '../../utils/timeout.svelte.js';
  import { useMenubarContext } from '../../menubar/MenubarContext.svelte.js';
  import { ownerDocument } from '../../utils/owner.js';
  import { useDirection } from '../../direction-provider/index.js';
  import { createOpenInteractionType } from '../../utils/popups/createOpenInteractionType.svelte.js';
  import { createTriggerFocusGuards } from '../../utils/popups/createTriggerFocusGuards.js';
  import { pressableTriggerOpenStateMapping } from '../../utils/popupStateMapping.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { useMenuRootContext } from '../MenuContext.svelte.js';
  import { useMenuFilterRuntime } from '../filter/MenuFilterState.svelte.js';
  import { createMenuFilterKeyDown } from '../filter/getMenuFilterKeyAction.js';
  import { findRootOwnerId } from '../utils/findRootOwnerId.js';
  import type { MenuStore } from '../store/MenuStore.svelte.js';
  import type { MenuTriggerProps, MenuTriggerState } from '../types.js';

  let {
    id: idProp,
    disabled: disabledProp = false,
    nativeButton = true,
    openOnHover: openOnHoverProp,
    delay = 100,
    closeDelay = 0,
    handle,
    payload,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: MenuTriggerProps<Payload> = $props();

  const generatedId = $props.id();
  const id = $derived(idProp ?? generatedId);

  const contextStore = useMenuRootContext<Payload>(true);
  const filterRuntime = useMenuFilterRuntime(true);
  const menubar = useMenubarContext(true);
  const floatingTree = useFloatingTree();
  const direction = useDirection();
  const allowMouseUpTimeout = new Timeout();
  let mouseUpAbortController: AbortController | null = null;
  let mouseDownPoint: { x: number; y: number } | null = null;

  const store = $derived.by<MenuStore<Payload>>(() => {
    if (handle) return handle.store;
    if (contextStore) return contextStore;
    throw new Error(
      'Base UI: <Menu.Trigger> must be either used within a <Menu.Root> component or provided with a handle.',
    );
  });

  let triggerElement = $state.raw<HTMLElement | null>(null);
  const disabled = $derived(disabledProp || store.disabled || (menubar?.disabled ?? false));

  const isActiveTrigger = $derived(
    store.open &&
      (store.activeTriggerId === id ||
        (store.activeTriggerElement != null && store.activeTriggerElement === triggerElement) ||
        (!handle &&
          store.activeTriggerId == null &&
          store.activeTriggerElement == null &&
          store.context.triggerElements.size <= 1)),
  );

  const isInMenubar = $derived(Boolean(menubar && !store.nested));
  // Upstream MenuTrigger.tsx:272-290 renders trigger focus guards while open (except inside Menubar)
  const hasFocusGuards = $derived(isActiveTrigger && !isInMenubar);

  $effect(() => {
    if (!isActiveTrigger && !menubar && !store.nested) {
      store.allowMouseUpTrigger = false;
    }
  });

  $effect(() => () => {
    allowMouseUpTimeout.clear();
    mouseUpAbortController?.abort();
  });

  $effect.pre(() => {
    const el = triggerElement;
    if (!el) return undefined;
    return store.registerTrigger(
      id,
      el,
      untrack(() => payload),
    );
  });

  $effect.pre(() => {
    store.updateTriggerPayload(id, payload);
  });

  $effect.pre(() => {
    if (!menubar || store.nested) return;
    store.setMenubar(menubar);
  });

  $effect.pre(() => {
    if (!menubar) return undefined;
    if (untrack(() => store.nested)) return undefined;
    return menubar.registerTrigger({
      id,
      getElement: () => triggerElement,
      getStore: () => store,
      isOpen: () => isActiveTrigger,
      isDisabled: () => disabled,
      openFromMenubar: (reason, event) => {
        store.setOpen(
          true,
          createChangeEventDetails(
            reason,
            event as MouseEvent | PointerEvent | KeyboardEvent | undefined,
            triggerElement ?? undefined,
          ),
        );
      },
      closeFromMenubar: (reason, event) => {
        store.setOpen(
          false,
          createChangeEventDetails(
            reason,
            event as MouseEvent | PointerEvent | KeyboardEvent | undefined,
            triggerElement ?? undefined,
          ),
        );
      },
    });
  });

  $effect.pre(() => {
    if (!menubar || store.nested) return;
    menubar.notifyTriggerOpenChange(id, isActiveTrigger, store.openChangeReason);
  });

  const parentMenubarHasSubmenuOpen = $derived(
    Boolean(menubar && !store.nested && menubar.hasSubmenuOpen),
  );
  const openOnHover = $derived(openOnHoverProp ?? parentMenubarHasSubmenuOpen);

  $effect.pre(() => {
    if (isActiveTrigger || store.context.triggerElements.size <= 1) {
      store.setOpenOnHover(openOnHover);
      store.setCloseDelay(closeDelay);
    }
  });

  const interactionTracker = createOpenInteractionType(
    () => store.open,
    (type) => {
      if (type != null) {
        store.openMethod = type;
      }
    },
  );

  const click = createClick(() => store.floatingRootContext, {
    enabled: () => !disabled,
    event: () => (isActiveTrigger && isInMenubar ? 'click' : 'mousedown'),
    stickIfOpen: () => (isInMenubar ? false : store.context.stickIfOpen),
  });

  const focus = createFocus(() => store.floatingRootContext, {
    enabled: () => !disabled && Boolean(isInMenubar && menubar?.hasSubmenuOpen),
  });

  let ignoreMixedToggleClick = false;
  const mixedToggleHandlers = $derived.by(() => {
    if (!isInMenubar) return {};
    const openNow = isActiveTrigger;
    return {
      onmousedown(event: BaseUIEvent<MouseEvent>) {
        if (event.baseUIHandlerPrevented) {
          return;
        }
        if (!openNow) {
          ignoreMixedToggleClick = true;
          ownerDocument(event.currentTarget as Element).addEventListener(
            'click',
            () => {
              ignoreMixedToggleClick = false;
            },
            { once: true },
          );
        }
      },
      onclick(event: BaseUIEvent<MouseEvent>) {
        if (ignoreMixedToggleClick) {
          ignoreMixedToggleClick = false;
          event.preventBaseUIHandler();
        }
      },
    };
  });

  function isMouseWithinTriggerBounds(event: MouseEvent, el: HTMLElement): boolean {
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return false;
    return (
      event.clientX >= rect.left &&
      event.clientX <= rect.right &&
      event.clientY >= rect.top &&
      event.clientY <= rect.bottom
    );
  }

  function handleDocumentMouseUp(mouseEvent: MouseEvent): void {
    allowMouseUpTimeout.clear();
    const downPoint = mouseDownPoint;
    mouseDownPoint = null;

    if (!triggerElement) {
      store.allowMouseUpTrigger = false;
      return;
    }
    const target = getTarget(mouseEvent) as Element | null;
    const isInsideMenu =
      contains(store.positionerElement, target) ||
      contains(store.popupElement, target) ||
      (target != null && findRootOwnerId(target) === store.rootId);

    if (isInsideMenu) {
      queueMicrotask(() => {
        store.allowMouseUpTrigger = false;
      });
    } else {
      store.allowMouseUpTrigger = false;
    }

    if (
      target === triggerElement ||
      contains(triggerElement, target) ||
      isInsideMenu ||
      isMouseWithinTriggerBounds(mouseEvent, triggerElement) ||
      (downPoint != null &&
        mouseEvent.clientX === downPoint.x &&
        mouseEvent.clientY === downPoint.y)
    ) {
      return;
    }

    if (floatingTree) {
      floatingTree.events.emit('close', { domEvent: mouseEvent, reason: REASONS.cancelOpen });
    } else {
      store.setOpen(false, createChangeEventDetails(REASONS.cancelOpen, mouseEvent));
    }
  }

  $effect(() => {
    if (isActiveTrigger && store.openChangeReason === REASONS.triggerHover) {
      const doc = ownerDocument(triggerElement);
      doc.addEventListener('mouseup', handleDocumentMouseUp, { once: true });
      return () => {
        doc.removeEventListener('mouseup', handleDocumentMouseUp);
      };
    }
    return undefined;
  });

  function onmousedown(event: BaseUIEvent<MouseEvent>): void {
    if (event.baseUIHandlerPrevented || disabled || event.button !== 0 || store.open) return;
    mouseDownPoint =
      triggerElement && isMouseWithinTriggerBounds(event, triggerElement)
        ? { x: event.clientX, y: event.clientY }
        : null;
    // Upstream MenuTrigger.tsx:249 — mousedown -> mouseup on a menu item should not trigger within 200ms
    allowMouseUpTimeout.start(200, () => {
      store.allowMouseUpTrigger = true;
    });

    const doc = ownerDocument(triggerElement);
    mouseUpAbortController?.abort();
    const controller = new AbortController();
    mouseUpAbortController = controller;

    doc.addEventListener('mouseup', handleDocumentMouseUp, {
      once: true,
      signal: controller.signal,
    });
  }

  function onfocus(): void {
    if (menubar && !store.nested) {
      menubar.setFocusedTriggerId(id);
    }
  }

  const hoverRef = createHoverReferenceInteraction(() => store.floatingRootContext, {
    enabled: () =>
      openOnHover &&
      !disabled &&
      (!menubar || store.nested || (parentMenubarHasSubmenuOpen && !isActiveTrigger)),
    mouseOnly: () => true,
    move: () => false,
    handleClose: () => safePolygon({ blockPointerEvents: !menubar }),
    restMs: () => (!menubar ? delay : 0),
    delay: () => ({ close: closeDelay }),
    getTriggerElement: () => triggerElement,
    externalTree: floatingTree ?? undefined,
    isActiveTrigger: () => isActiveTrigger || (!menubar && store.context.triggerElements.size <= 1),
    isClosing: () => store.transitionStatus === 'ending',
  });

  const { handlePreFocusGuardFocus, handleFocusTargetFocus } = createTriggerFocusGuards(
    () => store,
    () => triggerElement,
  );

  function isTypeaheadKey(event: KeyboardEvent): boolean {
    return (
      event.key.length === 1 &&
      event.key !== ' ' &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    );
  }

  function onkeydown(event: KeyboardEvent): void {
    if (disabled) return;
    const isRtl = direction.current === 'rtl';

    if (store.virtualFocus && store.open && !menubar) {
      const focusOwner = store.virtualFocusElement;
      if (focusOwner) {
        if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
          focusOwner.focus({ preventScroll: true });
          const relay = createMenuFilterKeyDown({
            store,
            getRtl: () => direction.current === 'rtl',
            getHasValue: () => (filterRuntime?.displayedValue ?? '') !== '',
          });
          relay(event);
          event.preventDefault();
          (event as BaseUIEvent<KeyboardEvent>).preventBaseUIHandler?.();
          return;
        }
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          (event as BaseUIEvent<KeyboardEvent>).preventBaseUIHandler?.();
          return;
        }
        if (isTypeaheadKey(event)) {
          focusOwner.focus({ preventScroll: true });
          return;
        }
      }
    }

    if (menubar && !store.nested) {
      const isVerticalBar = menubar.orientation === 'vertical';
      const nextKey = isVerticalBar ? 'ArrowDown' : isRtl ? 'ArrowLeft' : 'ArrowRight';
      const prevKey = isVerticalBar ? 'ArrowUp' : isRtl ? 'ArrowRight' : 'ArrowLeft';
      const openKey = isVerticalBar ? (isRtl ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown';

      if (event.key === nextKey) {
        event.preventDefault();
        menubar.focusAdjacentTrigger(id, 1, store.open, event);
        return;
      }
      if (event.key === prevKey) {
        event.preventDefault();
        menubar.focusAdjacentTrigger(id, -1, store.open, event);
        return;
      }
      if (event.key === 'Home') {
        event.preventDefault();
        menubar.focusAdjacentTrigger(id, 'first', store.open, event);
        return;
      }
      if (event.key === 'End') {
        event.preventDefault();
        menubar.focusAdjacentTrigger(id, 'last', store.open, event);
        return;
      }
      if (event.key === 'Enter' || event.key === ' ') {
        if (!isActiveTrigger) {
          store.setOpenHighlightTarget('first');
        }
        return;
      }
      if (event.key === openKey || (!isVerticalBar && event.key === 'ArrowUp')) {
        event.preventDefault();
        if (!store.open) {
          store.setOpenHighlightTarget(event.key === 'ArrowUp' ? 'last' : 'first');
          store.setOpen(
            true,
            createChangeEventDetails(REASONS.listNavigation, event, triggerElement ?? undefined),
          );
        } else {
          store.moveHighlight(event.key === 'ArrowUp' ? -1 : 1, true);
        }
        return;
      }
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      if (!isActiveTrigger) {
        store.setOpenHighlightTarget('first');
      }
      return;
    }

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!store.open) {
        store.setOpenHighlightTarget(event.key === 'ArrowDown' ? 'first' : 'last');
        store.setOpen(
          true,
          createChangeEventDetails(REASONS.listNavigation, event, triggerElement ?? undefined),
        );
      } else {
        store.moveHighlight(event.key === 'ArrowDown' ? 1 : -1, true);
      }
    }
  }

  const { getButtonProps, buttonAttachment } = createButton({
    disabled: () => disabled,
    native: () => nativeButton,
  });

  const triggerAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      triggerElement = node;
    });
    const cleanBtn = buttonAttachment(node);
    return () => {
      cleanBtn?.();
      untrack(() => {
        if (triggerElement === node) triggerElement = null;
      });
    };
  };

  let beforeGuardEl = $state.raw<HTMLSpanElement | null>(null);
  let afterGuardEl = $state.raw<HTMLSpanElement | null>(null);

  $effect.pre(() => {
    store.context.beforeTriggerFocusGuardEl = beforeGuardEl;
    store.context.triggerFocusTargetEl = afterGuardEl;
  });

  const triggerStateMapping: StateAttributesMapping<MenuTriggerState> = {
    open(value) {
      return pressableTriggerOpenStateMapping.open?.(value) ?? null;
    },
    disabled(value) {
      return value ? { 'data-disabled': '' } : null;
    },
  };

  const componentState = $derived<MenuTriggerState>({
    open: isActiveTrigger,
    disabled,
  });

  const menubarTabIndex = $derived(
    menubar && !store.nested ? (disabled ? -1 : menubar.isRovingActive(id) ? 0 : -1) : undefined,
  );

  const renderProps = $derived([
    focus().reference,
    click().reference,
    hoverRef(),
    store.triggerInteractionProps,
    interactionTracker.triggerProps,
    {
      id,
      ...(isInMenubar ? { role: 'menuitem' as const, tabindex: menubarTabIndex } : {}),
      'aria-haspopup': (store.virtualFocus ? 'dialog' : 'menu') as 'dialog' | 'menu',
      'aria-expanded': isActiveTrigger,
      'aria-controls': isActiveTrigger ? (store.listId ?? store.floatingId) : undefined,
      [CLICK_TRIGGER_IDENTIFIER]: '',
      onpointerdown(event: PointerEvent) {
        const isVirtual = isVirtualPointerEvent(event);
        store.virtualPress = isVirtual;
        if (!disabled && !store.open && isVirtual) {
          store.setOpenHighlightTarget('first');
        }
      },
      onmousemove() {
        store.allowMouseEnter = true;
      },
      onmousedown,
      onfocus,
      onkeydown,
    },
    mixedToggleHandlers,
    restProps,
    getButtonProps,
  ]);
</script>

{#if hasFocusGuards}
  <FocusGuard bind:ref={beforeGuardEl} onfocus={handlePreFocusGuardFocus} />
{/if}
<Render
  defaultTagName="button"
  {render}
  state={componentState}
  stateAttributesMapping={triggerStateMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={triggerAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
{#if hasFocusGuards}
  <FocusGuard bind:ref={afterGuardEl} onfocus={handleFocusTargetFocus} />
{/if}
