<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { isElement, isHTMLElement } from '@floating-ui/utils/dom';
  import { Render } from '../../use-render/index.js';
  import { createOpenChangeComplete } from '../../internals/createOpenChangeComplete.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { isDev } from '../../utils/env.js';
  import { warn } from '../../utils/log.js';
  import { ownerDocument } from '../../utils/owner.js';
  import {
    activeElement,
    contains,
    createHoverFloatingInteraction,
    createTypeahead,
    FloatingFocusManager,
    getTarget,
    isStationaryWebKitPointer,
    isTypeableElement,
  } from '../../floating/index.js';
  import { useDirection } from '../../direction-provider/index.js';
  import { COMPOSITE_KEYS } from '../../internals/composite/composite.js';
  import { useToolbarRootContext } from '../../toolbar/root/ToolbarRootContext.svelte.js';
  import { useMenubarContext } from '../../menubar/MenubarContext.svelte.js';
  import { popupTransitionStateMapping } from '../../utils/popupStateMapping.js';
  import {
    FOCUSABLE_POPUP_PROPS,
    getDisabledMountTransitionStyles,
  } from '../../utils/popups/popupHelpers.js';
  import {
    useMenuPositionerContext,
    useMenuRootContext,
    useMenuSubmenuRootContext,
  } from '../MenuContext.svelte.js';
  import {
    isCrossOrientationCloseKey,
    isMainOrientationKey,
    moveHighlightFrom,
  } from '../filter/moveHighlightFrom.js';
  import { isRefocusingOwner, refocusOwner } from '../filter/refocusOwner.js';
  import type { MenuPopupProps, MenuPopupState } from '../types.js';

  let {
    id: idProp,
    finalFocus,
    'aria-label': ariaLabelProp,
    'aria-labelledby': ariaLabelledByProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: MenuPopupProps = $props();

  const store = useMenuRootContext();
  const positioner = useMenuPositionerContext();
  const submenuContext = useMenuSubmenuRootContext();
  const direction = useDirection();
  const insideToolbar = useToolbarRootContext(true) != null;
  const menubarFromContext = useMenubarContext(true);
  const effectiveMenubar = $derived(menubarFromContext ?? store.rootMenubar);

  let popupElement = $state.raw<HTMLElement | null>(null);
  let renderHasAriaLabel = $state(false);
  let beforeContentGuardEl = $state.raw<HTMLSpanElement | null>(null);
  let pointerType = 'mouse';

  $effect.pre(() => {
    store.context.beforeContentFocusGuardEl = beforeContentGuardEl;
  });

  if (isDev()) {
    $effect(() => {
      if (typeof process !== 'undefined' && process.env?.NODE_ENV === 'production') {
        return;
      }
      if (store.virtualFocus && store.open && store.virtualFocusElement === null) {
        warn(
          'A filterable menu opened without a <Menu.Input>. Render the input inside ' +
            '<Menu.Popup>, or drop <Menu.FilterProvider> for a menu that does not filter.',
        );
      }
    });
  }

  // Apply keyboard-requested initial item highlight once MenuPopup and items have mounted
  $effect(() => {
    void store.itemsVersion;
    if (store.open && popupElement) {
      untrack(() => {
        if (
          !store.hasOpenSubmenu &&
          store.peekOpenHighlightTarget() &&
          store.getFocusableItems().length > 0
        ) {
          const target = store.consumeOpenHighlightTarget();
          if (target) {
            store.moveHighlight(target, !store.virtualFocus, true, REASONS.none);
          }
        }
      });
    }
  });

  createOpenChangeComplete({
    enabled: () => store.open,
    open: () => store.open,
    getElement: () => popupElement,
    onComplete() {
      if (store.open) {
        store.context.onOpenChangeComplete?.(true);
      }
    },
  });

  createHoverFloatingInteraction(store.floatingRootContext, {
    enabled: () =>
      (store.openOnHover || store.nested) &&
      !store.disabled &&
      !store.isContextMenu &&
      !effectiveMenubar,
    closeDelay: () => store.closeDelay,
  });

  const typeahead = createTypeahead(store.floatingRootContext, {
    enabled: () => store.open && !store.disabled && !store.virtualFocus,
    listRef: () => store.getItemLabels(),
    elementsRef: () => store.getItemElements(),
    activeIndex: () => store.getActiveIndex(),
    onTypingChange(typing) {
      store.isTyping = typing;
    },
    onMatch(index, event) {
      store.highlightIndex(index, true, REASONS.keyboard, event);
    },
  });

  function trackPointerType(event: PointerEvent): void {
    pointerType = event.pointerType || 'mouse';
  }

  function restoreInputFocus(event: MouseEvent, enteredTrigger: boolean): void {
    const focusOwner = store.virtualFocusElement;
    if (!store.open || !focusOwner || !popupElement) {
      return;
    }

    const activeEl = activeElement(ownerDocument(popupElement));
    if (activeEl === focusOwner || contains(popupElement, activeEl)) {
      return;
    }

    let submenuTrigger: HTMLElement | null = null;
    const nearestPopup = event.composedPath().find((node) => {
      if (!isHTMLElement(node)) {
        return false;
      }
      if (node.getAttribute('role') === 'dialog' || node.hasAttribute('data-rootownerid')) {
        return true;
      }
      if (node.hasAttribute('aria-haspopup')) {
        submenuTrigger = node;
      }
      return false;
    });
    if (nearestPopup !== popupElement) {
      return;
    }

    if (store.nestedFocusElement && !(enteredTrigger && submenuTrigger)) {
      return;
    }
    if (
      enteredTrigger &&
      submenuTrigger &&
      isElement(event.relatedTarget) &&
      contains(submenuTrigger, event.relatedTarget)
    ) {
      return;
    }
    refocusOwner(focusOwner);
  }

  function onkeydown(event: KeyboardEvent): void {
    if (insideToolbar && COMPOSITE_KEYS.has(event.key)) {
      event.stopPropagation();
    }
    if (store.disabled || !store.open) return;

    if (store.virtualFocus) {
      submenuContext?.onPopupKeyDown?.(event);
      if (event.defaultPrevented) {
        return;
      }
      const target = getTarget(event);
      if (target !== store.virtualFocusElement && !isTypeableElement(target)) {
        if (isCrossOrientationCloseKey(event.key, store.orientation, direction.current === 'rtl')) {
          store.virtualFocusElement?.focus({ preventScroll: true });
          event.stopPropagation();
        }
      }
      return;
    }

    if (event.key === 'Tab' && (event.shiftKey || (store.isContextMenu && !store.nested))) {
      const target = getTarget(event) as Element | null;
      if (target && popupElement && !contains(popupElement, target)) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      const triggerToFocus = isHTMLElement(store.activeTriggerElement)
        ? store.activeTriggerElement
        : null;
      const details = createChangeEventDetails(REASONS.focusOut, event);
      store.setOpen(false, details);
      if (!details.isCanceled && triggerToFocus) {
        triggerToFocus.focus();
      }
      return;
    }
    const isRtl = direction.current === 'rtl';
    const isVertical = store.orientation === 'vertical';
    const nextItemKey = isVertical ? 'ArrowDown' : isRtl ? 'ArrowLeft' : 'ArrowRight';
    const prevItemKey = isVertical ? 'ArrowUp' : isRtl ? 'ArrowRight' : 'ArrowLeft';
    const closeSubmenuKey =
      store.orientation === 'horizontal' ? 'ArrowUp' : isRtl ? 'ArrowRight' : 'ArrowLeft';

    const target = event.target as Node | null;
    const isTargetCustomContent =
      target != null &&
      target !== popupElement &&
      target !== store.listElement &&
      !store
        .getConnectedItems()
        .some((item) => item.element === target || item.element.contains(target));

    if (event.key === nextItemKey) {
      event.preventDefault();
      event.stopPropagation();
      store.moveHighlight(
        isTargetCustomContent ? 'first' : 1,
        true,
        false,
        REASONS.keyboard,
        event,
      );
      return;
    }
    if (event.key === prevItemKey) {
      event.preventDefault();
      event.stopPropagation();
      store.moveHighlight(
        isTargetCustomContent ? 'last' : -1,
        true,
        false,
        REASONS.keyboard,
        event,
      );
      return;
    }
    if (event.key === 'Home') {
      event.preventDefault();
      event.stopPropagation();
      store.moveHighlight('first', true, false, REASONS.keyboard, event);
      return;
    }
    if (event.key === 'End') {
      event.preventDefault();
      event.stopPropagation();
      store.moveHighlight('last', true, false, REASONS.keyboard, event);
      return;
    }
    if (
      (event.key === 'Enter' || (event.key === ' ' && !store.isTyping)) &&
      event.target === popupElement &&
      store.highlightedElement
    ) {
      event.preventDefault();
      event.stopPropagation();
      store.highlightedElement.click();
      return;
    }
    if (store.nested && event.key === closeSubmenuKey) {
      event.preventDefault();
      event.stopPropagation();
      const trigger = store.activeTriggerElement;
      const parentMenu = store.parentMenu;
      store.setOpen(false, createChangeEventDetails(REASONS.listNavigation, event));
      if (parentMenu?.virtualFocus) {
        if (parentMenu.virtualFocusElement) {
          refocusOwner(parentMenu.virtualFocusElement);
        }
        if (isHTMLElement(trigger)) {
          if (isMainOrientationKey(event.key, parentMenu.orientation)) {
            moveHighlightFrom(parentMenu, trigger, event, {
              orientation: parentMenu.orientation,
              rtl: isRtl,
              loopFocus: parentMenu.loopFocus,
              allowEscape: parentMenu.allowEscape,
            });
          } else {
            parentMenu.setHighlightedElement(trigger, false, false, REASONS.none);
          }
        }
      } else if (isHTMLElement(trigger)) {
        trigger.focus();
      }
      return;
    }
    if (effectiveMenubar) {
      const nextMenuKey =
        effectiveMenubar.orientation === 'horizontal'
          ? isRtl
            ? 'ArrowLeft'
            : 'ArrowRight'
          : 'ArrowDown';
      const prevMenuKey =
        effectiveMenubar.orientation === 'horizontal'
          ? isRtl
            ? 'ArrowRight'
            : 'ArrowLeft'
          : 'ArrowUp';
      if (event.key === nextMenuKey) {
        event.preventDefault();
        event.stopPropagation();
        effectiveMenubar.focusAdjacentTrigger(store.rootStore.activeTriggerId, 1, true, event);
      } else if (!store.nested && event.key === prevMenuKey) {
        event.preventDefault();
        event.stopPropagation();
        effectiveMenubar.focusAdjacentTrigger(store.rootStore.activeTriggerId, -1, true, event);
      }
    }
  }

  function onpointerleave(event: PointerEvent): void {
    if (!store.open || event.pointerType === 'touch' || store.nested) return;
    if (!store.resetOnPointerLeave || !store.pointerModality) return;
    const wasFocusedOnItem =
      !store.virtualFocus &&
      popupElement &&
      document.activeElement &&
      document.activeElement !== popupElement &&
      popupElement.contains(document.activeElement);
    if (store.highlightedElement) {
      store.setHighlightedElement(null, false, false, REASONS.pointer, event);
    }
    if (wasFocusedOnItem) {
      (store.listElement ?? popupElement)?.focus({ preventScroll: true });
    }
  }

  function onfocusin(event: FocusEvent): void {
    const target = getTarget(event);
    // Notify filterable ancestor that a nested submenu popup took real focus
    if (
      store.nested &&
      store.parentMenu?.virtualFocus &&
      isHTMLElement(target) &&
      !isRefocusingOwner()
    ) {
      store.parentMenu.nestedFocusElement = target;
      if (!store.virtualFocus && store.parentMenu.highlightedElement != null) {
        store.parentMenu.setHighlightedElement(null, false, false, REASONS.none);
      }
    }

    if (!store.virtualFocus) return;

    if (target === store.virtualFocusElement) {
      store.nestedFocusElement = null;
    }

    // Focus landing on the popup itself (focus manager fallback) moves on to the input.
    if (store.open && target === popupElement) {
      store.virtualFocusElement?.focus({ preventScroll: true });
    }
  }

  const popupAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      popupElement = node;
      renderHasAriaLabel = ariaLabelProp == null && node.hasAttribute('aria-label');
      store.setPopupElement(node);
    });
    return () => {
      untrack(() => {
        if (popupElement === node) {
          popupElement = null;
          renderHasAriaLabel = false;
          store.setPopupElement(null);
        }
      });
    };
  };

  $effect.pre(() => {
    const customId = typeof idProp === 'string' ? idProp : undefined;
    store.setPopupId(customId);
    return () => {
      store.setPopupId(undefined);
    };
  });

  const componentState = $derived<MenuPopupState>({
    open: store.open,
    side: positioner.side,
    align: positioner.align,
    transitionStatus: store.transitionStatus,
    nested: store.nested,
    instant: store.instantType,
  });

  const ariaLabelledBy = $derived.by(() => {
    if (ariaLabelledByProp != null) {
      return ariaLabelledByProp;
    }
    if (ariaLabelProp || renderHasAriaLabel) {
      return undefined;
    }
    return store.activeTriggerElement
      ? store.activeTriggerElement.id || undefined
      : (store.activeTriggerId ?? undefined);
  });

  const renderProps = $derived([
    store.floatingInteractionProps,
    typeahead().floating,
    {
      id: store.floatingId,
      ...(store.virtualFocus
        ? {
            role: 'dialog' as const,
            'aria-label': ariaLabelProp,
            'aria-labelledby': ariaLabelledBy,
            onmousedown(event: MouseEvent) {
              if (getTarget(event) === event.currentTarget) {
                event.preventDefault();
              }
            },
            onpointerdown: trackPointerType,
            onpointerover: trackPointerType,
            onmouseover(event: MouseEvent) {
              if (pointerType === 'mouse' && store.nestedFocusElement) {
                restoreInputFocus(event, true);
              }
            },
          }
        : store.listElement
          ? { role: 'presentation' as const }
          : {
              role: 'menu' as const,
              'aria-label': ariaLabelProp,
              'aria-labelledby': ariaLabelledBy,
              'aria-orientation': store.orientation !== 'vertical' ? store.orientation : undefined,
            }),
      ...FOCUSABLE_POPUP_PROPS,
      onmouseenter() {
        store.cancelSiblingClose();
      },
      onmousemove(event: MouseEvent) {
        store.allowMouseEnter = true;
        if (store.virtualFocus && pointerType === 'mouse') {
          restoreInputFocus(event, false);
        }
      },
      onpointermove(event: PointerEvent) {
        if (store.virtualFocus) {
          trackPointerType(event);
        }
        if (isStationaryWebKitPointer(event)) {
          return;
        }
        if (event.pointerType !== 'touch') {
          store.pointerModality = true;
        }
      },
      onfocusin,
      onkeydown,
      onpointerleave,
    },
    getDisabledMountTransitionStyles(store.transitionStatus),
    restProps,
    { 'data-rootownerid': store.rootId },
  ]);

  const isStandaloneRoot = $derived(!store.nested && !store.isContextMenu && !effectiveMenubar);

  const initialFocusProp = $derived.by(() => {
    if (store.virtualFocus) {
      const openedByHover = store.open && store.openChangeReason === REASONS.triggerHover;
      const mayFocusInput =
        !store.nested ||
        (store.open &&
          (store.openMethod === 'keyboard' ||
            store.openChangeReason === REASONS.listNavigation ||
            store.openChangeReason === REASONS.triggerHover ||
            store.openChangeReason === REASONS.triggerPress));
      if (!mayFocusInput) {
        return false as const;
      }
      return () => {
        if (store.hasOpenSubmenu) {
          return false;
        }
        const touchOpen =
          (store.openMethod === 'touch' || store.openMethod === 'pen') && !store.virtualPress;
        if (openedByHover || touchOpen) {
          return false;
        }
        const focusTarget = store.virtualFocusElement;
        if (!focusTarget) {
          return false;
        }
        const activeEl = activeElement(ownerDocument(focusTarget));
        if (
          !store.nested &&
          activeEl &&
          activeEl !== focusTarget &&
          activeEl.closest('[data-base-ui-focusable]') &&
          !contains(popupElement, activeEl)
        ) {
          return false;
        }
        return focusTarget;
      };
    }
    return store.nested
      ? (false as const)
      : () => {
          if (store.hasOpenSubmenu) {
            return false;
          }
          const activeEl = popupElement ? activeElement(ownerDocument(popupElement)) : null;
          if (activeEl && contains(popupElement, activeEl)) {
            return false;
          }
          return store.highlightedElement ?? store.listElement ?? popupElement;
        };
  });

  const defaultReturnFocus = $derived.by(() => {
    if (store.openChangeReason === REASONS.siblingOpen) {
      return false;
    }
    if (store.nested && submenuContext?.getReturnElement) {
      return () => submenuContext.getReturnElement?.() ?? null;
    }
    if (store.nested && !store.virtualFocus && store.parentMenu?.virtualFocus) {
      return () => store.parentMenu?.virtualFocusElement ?? null;
    }
    if (store.openChangeReason === REASONS.focusOut && isHTMLElement(store.activeTriggerElement)) {
      return () => (isHTMLElement(store.activeTriggerElement) ? store.activeTriggerElement : null);
    }
    return (
      isStandaloneRoot ||
      store.isContextMenu ||
      Boolean(store.activeTriggerElement) ||
      (Boolean(effectiveMenubar) &&
        !store.nested &&
        store.openChangeReason !== REASONS.outsidePress)
    );
  });
</script>

<FloatingFocusManager
  context={store.floatingRootContext}
  openInteractionType={store.openMethod}
  modal={store.isContextMenu}
  disabled={!store.mounted}
  closeOnFocusOut={!(store.nested && store.openChangeReason === REASONS.triggerHover)}
  initialFocus={initialFocusProp}
  returnFocus={finalFocus ?? defaultReturnFocus}
  restoreFocus={true}
  externalTree={!effectiveMenubar ? store.context.floatingTreeRoot : undefined}
  getInsideElements={() => [
    ...(isStandaloneRoot ? [store.context.beforeTriggerFocusGuardEl] : []),
    ...store.getOpenSubmenuShadowHosts(),
  ]}
  previousFocusableElement={isHTMLElement(store.activeTriggerElement)
    ? store.activeTriggerElement
    : undefined}
  nextFocusableElement={isStandaloneRoot ? () => store.context.triggerFocusTargetEl : undefined}
  bind:beforeContentFocusGuardRef={beforeContentGuardEl}
>
  <Render
    defaultTagName="div"
    {render}
    state={componentState}
    stateAttributesMapping={popupTransitionStateMapping}
    class={classProp}
    style={styleProp}
    bind:ref
    attachment={popupAttachment}
    props={renderProps}
  >
    {@render children?.()}
  </Render>
</FloatingFocusManager>
