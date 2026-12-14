<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/index.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import {
    CLICK_TRIGGER_IDENTIFIER,
    createClick,
    createHoverReferenceInteraction,
    getTarget,
    isStationaryWebKitPointer,
    isVirtualPointerEvent,
    safePolygon,
  } from '../../floating/index.js';
  import { useDirection } from '../../direction-provider/index.js';
  import { isDev } from '../../utils/env.js';
  import { isElementDisabled } from '../../utils/isElementDisabled.js';
  import { warn } from '../../utils/log.js';
  import { platform } from '../../utils/platform/index.js';
  import { createOpenInteractionType } from '../../utils/popups/createOpenInteractionType.svelte.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import type { BaseUIEvent } from '../../types/index.js';
  import {
    useMenuParentContext,
    useMenuRootContext,
    useMenuSubmenuRootContext,
  } from '../MenuContext.svelte.js';
  import { useFilterRuntimeForStore } from '../filter/MenuFilterState.svelte.js';
  import { createFilterItem } from '../filter/createFilterItem.svelte.js';
  import type { MenuSubmenuTriggerProps, MenuSubmenuTriggerState } from '../types.js';

  const submenuTriggerMapping: StateAttributesMapping<MenuSubmenuTriggerState> = {
    open(value) {
      return value ? { 'data-popup-open': '' } : null;
    },
    disabled(value) {
      return value ? { 'data-disabled': '' } : null;
    },
    highlighted(value) {
      return value ? { 'data-highlighted': '' } : null;
    },
  };

  let {
    id: idProp,
    label,
    disabled: disabledProp = false,
    nativeButton = false,
    openOnHover = true,
    delay = 100,
    closeDelay = 0,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: MenuSubmenuTriggerProps = $props();

  const generatedId = $props.id();
  const id = $derived(idProp ?? generatedId);

  const submenuRootContext = useMenuSubmenuRootContext();
  if (!submenuRootContext) {
    throw new Error('Base UI: <Menu.SubmenuTrigger> must be placed in <Menu.SubmenuRoot>.');
  }

  const submenuStore = useMenuRootContext();
  const parentStore = useMenuParentContext();
  const direction = useDirection();

  const parentFilterRuntime = useFilterRuntimeForStore(parentStore);
  const filterItem = createFilterItem({
    runtime: parentFilterRuntime,
    getLabel: () => label,
    getRetainGroup: () => submenuStore.mounted,
  });

  const visible = $derived(
    parentFilterRuntime ? filterItem.visible || submenuStore.mounted : true,
  );

  // Filtering the trigger out unmounts it, leaving its submenu open with no anchor.
  $effect.pre(() => {
    if (parentFilterRuntime && !filterItem.visible && submenuStore.open) {
      submenuStore.setOpen(false, createChangeEventDetails(REASONS.none));
    }
  });

  let triggerEl = $state.raw<HTMLElement | null>(null);
  let focusReturnedThroughGuard = false;
  let lastPointerType = '';
  const disabled = $derived(
    disabledProp || submenuStore.disabled || (parentStore?.disabled ?? false),
  );
  const highlighted = $derived(parentStore?.isHighlighted(triggerEl) ?? false);
  const parentVirtualFocus = $derived(parentStore?.virtualFocus ?? false);

  if (isDev()) {
    $effect(() => {
      if (typeof process !== 'undefined' && process.env?.NODE_ENV === 'production') {
        return;
      }
      const el = triggerEl;
      if (el && isElementDisabled(el) && !disabled) {
        warn(
          'A disabled element was detected on <Menu.SubmenuTrigger>. To properly disable the trigger, use the `disabled` prop on the component instead of setting it on the rendered element.',
        );
      }
    });
  }

  // Register as trigger for the submenu (re-registers when id changes)
  $effect.pre(() => {
    const el = triggerEl;
    if (!el) return undefined;
    return submenuStore.registerTrigger(id, el, undefined);
  });

  // Track focus returning through beforeContentFocusGuard inside submenu positioner (Shadow DOM safe)
  $effect.pre(() => {
    const posEl = submenuStore.positionerElement;
    if (!submenuStore.open || !posEl) {
      focusReturnedThroughGuard = false;
      return undefined;
    }

    function handleGuardFocusOut(event: FocusEvent): void {
      if (getTarget(event) === submenuStore.context.beforeContentFocusGuardEl) {
        focusReturnedThroughGuard = event.relatedTarget === triggerEl;
      }
    }

    posEl.addEventListener('focusout', handleGuardFocusOut, true);
    return () => {
      focusReturnedThroughGuard = false;
      posEl.removeEventListener('focusout', handleGuardFocusOut, true);
    };
  });

  $effect.pre(() => {
    submenuStore.setOpenOnHover(openOnHover);
    submenuStore.setCloseDelay(closeDelay);
  });

  const interactionTracker = createOpenInteractionType(
    () => submenuStore.open,
    (type) => {
      if (type != null) {
        submenuStore.openMethod = type;
      }
    },
  );

  const click = createClick(() => submenuStore.floatingRootContext, {
    enabled: () => !disabled,
    event: () => 'mousedown',
    toggle: () => true,
    ignoreMouse: () => openOnHover,
    stickIfOpen: () => openOnHover,
  });

  const hoverRef = createHoverReferenceInteraction(() => submenuStore.floatingRootContext, {
    enabled: () => !disabled && openOnHover,
    mouseOnly: () => true,
    move: () => true,
    restMs: () => delay,
    handleClose: () => safePolygon({ blockPointerEvents: true }),
    delay: () => ({ open: delay, close: closeDelay }),
    shouldOpen: () => (delay > 0 ? (parentStore?.allowMouseEnter ?? true) : true),
    getTriggerElement: () => triggerEl,
    externalTree: submenuStore.context.floatingTreeRoot,
    isActiveTrigger: () => true,
    isClosing: () => submenuStore.transitionStatus === 'ending',
    guardStaleOpen: () => true,
  });

  const { getButtonProps, buttonAttachment } = createButton({
    disabled: () => disabled,
    focusableWhenDisabled: () => true,
    composite: () => true,
    native: () => nativeButton,
  });

  function onkeydown(event: KeyboardEvent): void {
    if (disabled) return;
    if (event.key === ' ' && parentStore?.isTyping) {
      event.preventDefault();
      return;
    }

    if (submenuRootContext?.onTriggerKeyDown) {
      submenuRootContext.onTriggerKeyDown(event);
      if (
        event.defaultPrevented ||
        (event as BaseUIEvent<KeyboardEvent>).baseUIHandlerPrevented
      ) {
        return;
      }
    }

    const isRtl = direction.current === 'rtl';
    const openKey =
      parentStore?.orientation === 'horizontal' ? 'ArrowDown' : isRtl ? 'ArrowLeft' : 'ArrowRight';
    if (event.key === openKey) {
      event.preventDefault();
      event.stopPropagation();
      parentStore?.setHighlightedElement(null, false, false, REASONS.none);
      if (submenuStore.open) {
        if (submenuStore.virtualFocus) {
          submenuStore.virtualFocusElement?.focus({ preventScroll: true });
        } else {
          submenuStore.moveHighlight('first', true, true, REASONS.keyboard, event);
        }
        return;
      }
      submenuStore.setOpenHighlightTarget('first');
      submenuStore.setOpen(
        true,
        createChangeEventDetails(REASONS.listNavigation, event, triggerEl ?? undefined),
      );
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      if (!submenuStore.open) {
        submenuStore.setOpenHighlightTarget('first');
      }
    }
  }

  function onkeyup(event: KeyboardEvent): void {
    if (event.key === ' ' && parentStore?.isTyping) {
      event.preventDefault();
    }
  }

  function onpointerdown(event: PointerEvent): void {
    lastPointerType = event.pointerType;
    submenuStore.virtualPress = isVirtualPointerEvent(event);
  }

  function onmousedown(event: MouseEvent): void {
    if (parentVirtualFocus) {
      event.preventDefault();
    }
  }

  function onclick(event: MouseEvent): void {
    if (!submenuStore.virtualFocus) return;
    const isKeyboardActivation = event.detail === 0;
    const interactionType = isKeyboardActivation ? 'keyboard' : lastPointerType || 'mouse';
    lastPointerType = '';
    if (
      submenuStore.open &&
      (interactionType === 'keyboard' ||
        (interactionType === 'mouse' &&
          submenuStore.openChangeReason === REASONS.triggerPress))
    ) {
      submenuStore.virtualFocusElement?.focus({ preventScroll: true });
    }
  }

  function onmouseenter(event: MouseEvent): void {
    if (!disabled && parentStore?.highlightItemOnHover && triggerEl) {
      parentStore.pointerModality = true;
      if (parentStore.highlightedElement !== triggerEl) {
        parentStore.setHighlightedElement(triggerEl, false, false, REASONS.pointer, event);
      }
    }
  }

  function onpointermove(event: MouseEvent): void {
    if (isStationaryWebKitPointer(event)) {
      return;
    }
    if (!disabled && parentStore?.highlightItemOnHover && triggerEl) {
      parentStore.pointerModality = true;
      if (parentStore.highlightedElement !== triggerEl) {
        parentStore.setHighlightedElement(
          triggerEl,
          !parentVirtualFocus,
          false,
          REASONS.pointer,
          event,
        );
      } else if (!parentVirtualFocus && document.activeElement !== triggerEl) {
        triggerEl.focus({ preventScroll: true });
      }
    }
  }

  function onfocus(event: BaseUIEvent<FocusEvent>): void {
    // Plain parent menu moves DOM focus on pointer cross; keep focus in open filterable submenu input
    if (
      submenuStore.virtualFocus &&
      submenuStore.open &&
      submenuStore.virtualFocusElement &&
      event.relatedTarget === submenuStore.virtualFocusElement
    ) {
      event.preventBaseUIHandler?.();
      submenuStore.virtualFocusElement.focus({ preventScroll: true });
      return;
    }

    if (focusReturnedThroughGuard) {
      focusReturnedThroughGuard = false;
      if (submenuStore.open) {
        submenuStore.setOpen(
          false,
          createChangeEventDetails(REASONS.focusOut, event, triggerEl ?? undefined),
        );
      }
    }
    if (triggerEl && !triggerEl.hasAttribute('disabled') && parentStore) {
      if (parentStore.highlightedElement !== triggerEl) {
        parentStore.setHighlightedElement(triggerEl, false, false, REASONS.none, event);
      }
    }
  }

  function onblur(): void {
    if (parentStore && !parentVirtualFocus && parentStore.highlightedElement === triggerEl) {
      parentStore.setHighlightedElement(null, false, false, REASONS.none);
    }
  }

  const triggerAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      triggerEl = node;
    });
    const unregisterFilter = filterItem.trackElement(node);
    const unregisterParentItem = parentStore?.registerItem({
      element: node,
      getLabel: () => label ?? node.textContent?.trim() ?? '',
      isDisabled: () => disabled,
      isNativelyDisabled: () => node.hasAttribute('disabled'),
      isSubmenuTrigger: true,
      openSubmenu: () => {
        if (!submenuStore.open && !disabled) {
          submenuStore.setOpen(
            true,
            createChangeEventDetails(REASONS.listNavigation, undefined, node),
          );
        }
      },
    });
    const cleanBtn = buttonAttachment(node);
    return () => {
      unregisterFilter();
      unregisterParentItem?.();
      cleanBtn?.();
      untrack(() => {
        if (triggerEl === node) triggerEl = null;
      });
    };
  };

  const componentState = $derived<MenuSubmenuTriggerState>({
    open: submenuStore.open,
    disabled,
    highlighted,
  });

  const openedByKeyboard = $derived(
    submenuStore.openChangeReason === REASONS.listNavigation ||
      submenuStore.openMethod === 'keyboard',
  );
  const shouldOmitExpanded = $derived(
    submenuStore.open && openedByKeyboard && platform.screenReader.voiceOver,
  );
  const ariaSelected = $derived(parentStore?.getWebkitAriaSelected(highlighted));

  const renderProps = $derived([
    click().reference,
    hoverRef(),
    submenuStore.triggerInteractionProps,
    interactionTracker.triggerProps,
    {
      id,
      role: 'menuitem',
      tabindex: parentVirtualFocus ? -1 : !(submenuStore.open || highlighted) ? -1 : 0,
      'aria-haspopup': (submenuStore.virtualFocus ? 'dialog' : 'menu') as 'dialog' | 'menu',
      'aria-expanded': shouldOmitExpanded ? undefined : submenuStore.open,
      'aria-controls': submenuStore.open ? submenuStore.floatingId : undefined,
      'aria-disabled': disabled ? 'true' : undefined,
      'aria-selected': ariaSelected,
      [CLICK_TRIGGER_IDENTIFIER]: '',
      onkeydown,
      onkeyup,
      onpointerdown,
      onmousedown,
      onclick,
      onmouseenter,
      onpointermove,
      onmousemove: onpointermove,
      onfocus,
      onblur,
    },
    restProps,
    getButtonProps,
  ]);
</script>

{#if visible}
  <Render
    defaultTagName="div"
    {render}
    state={componentState}
    stateAttributesMapping={submenuTriggerMapping}
    class={classProp}
    style={styleProp}
    bind:ref
    attachment={triggerAttachment}
    props={renderProps}
  >
    {@render children?.()}
  </Render>
{/if}
