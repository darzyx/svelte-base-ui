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
    createHoverReferenceInteraction,
    FocusGuard,
    getTarget,
    safePolygon,
    useFloatingTree,
  } from '../../floating/index.js';
  import { Timeout } from '../../utils/timeout.svelte.js';
  import { useMenubarContext } from '../../menubar/MenubarContext.svelte.js';
  import { ownerDocument } from '../../utils/owner.js';
  import { useDirection } from '../../direction-provider/index.js';
  import { createOpenInteractionType } from '../../utils/popups/createOpenInteractionType.svelte.js';
  import { createTriggerFocusGuards } from '../../utils/popups/createTriggerFocusGuards.js';
  import {
    pressableTriggerOpenStateMapping,
    triggerOpenStateMapping,
  } from '../../utils/popupStateMapping.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { useMenuRootContext } from '../MenuContext.svelte.js';
  import { findRootOwnerId } from '../utils/findRootOwnerId.js';
  import type { MenuStore } from '../store/MenuStore.svelte.js';
  import type { MenuTriggerProps, MenuTriggerState } from '../types.js';

  let {
    id: idProp,
    disabled: disabledProp = false,
    nativeButton = true,
    openOnHover = false,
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
  const menubar = useMenubarContext(true);
  const floatingTree = useFloatingTree();
  const direction = useDirection();
  const allowMouseUpTimeout = new Timeout();
  let mouseUpAbortController: AbortController | null = null;

  const store = $derived.by<MenuStore<Payload>>(() => {
    if (handle) return handle.store;
    if (contextStore) return contextStore;
    throw new Error(
      'Base UI: <Menu.Trigger> must be rendered inside <Menu.Root> or given a `handle` prop.',
    );
  });

  let triggerElement = $state.raw<HTMLElement | null>(null);
  const disabled = $derived(disabledProp || store.disabled);

  const isActiveTrigger = $derived(
    store.open &&
      (store.activeTriggerId === id ||
        (store.activeTriggerElement != null && store.activeTriggerElement === triggerElement) ||
        (!handle && store.activeTriggerId == null && store.activeTriggerElement == null)),
  );

  // Upstream MenuTrigger.tsx:272-290 renders trigger focus guards while open (except inside Menubar)
  const hasFocusGuards = $derived(isActiveTrigger && !menubar);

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
    return store.registerTrigger(id, el, untrack(() => payload));
  });

  $effect.pre(() => {
    store.updateTriggerPayload(id, payload);
  });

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
    event: () => (isActiveTrigger && menubar ? 'click' : 'mousedown'),
    stickIfOpen: () => store.context.stickIfOpen,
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

  function onmousedown(event: MouseEvent): void {
    if (disabled || event.button !== 0 || store.open) return;
    // Upstream MenuTrigger.tsx:249 — mousedown -> mouseup on a menu item should not trigger within 200ms
    allowMouseUpTimeout.start(200, () => {
      store.allowMouseUpTrigger = true;
    });

    const doc = ownerDocument(triggerElement);
    mouseUpAbortController?.abort();
    const controller = new AbortController();
    mouseUpAbortController = controller;

    doc.addEventListener(
      'mouseup',
      (mouseEvent) => {
        allowMouseUpTimeout.clear();
        store.allowMouseUpTrigger = false;

        if (!triggerElement) return;
        const target = getTarget(mouseEvent) as Element | null;
        if (
          target === triggerElement ||
          contains(triggerElement, target) ||
          contains(store.positionerElement, target) ||
          contains(store.popupElement, target) ||
          (target != null && findRootOwnerId(target) === store.rootId) ||
          isMouseWithinTriggerBounds(mouseEvent, triggerElement)
        ) {
          return;
        }

        if (floatingTree) {
          floatingTree.events.emit('close', { domEvent: mouseEvent, reason: REASONS.cancelOpen });
        } else {
          store.setOpen(false, createChangeEventDetails(REASONS.cancelOpen, mouseEvent));
        }
      },
      { once: true, signal: controller.signal },
    );
  }

  function onfocus(): void {
    if (menubar && !store.nested) {
      menubar.setFocusedMenuId(store.floatingId);
    }
  }

  const hoverRef = createHoverReferenceInteraction(() => store.floatingRootContext, {
    enabled: () => !disabled && (openOnHover || (menubar?.hasSubmenuOpen ?? false)),
    mouseOnly: () => true,
    move: () => false,
    handleClose: () => safePolygon(),
    delay: () => ({ open: menubar?.hasSubmenuOpen ? 0 : delay, close: closeDelay }),
    getTriggerElement: () => triggerElement,
    isActiveTrigger: () => isActiveTrigger || store.context.triggerElements.size <= 1,
    isClosing: () => store.transitionStatus === 'ending',
  });

  const { handlePreFocusGuardFocus, handleFocusTargetFocus } = createTriggerFocusGuards(
    () => store,
    () => triggerElement,
  );

  function onkeydown(event: KeyboardEvent): void {
    if (disabled) return;
    const isRtl = direction.current === 'rtl';

    if (menubar && !store.nested) {
      const isVerticalBar = menubar.orientation === 'vertical';
      const nextKey = isVerticalBar ? 'ArrowDown' : isRtl ? 'ArrowLeft' : 'ArrowRight';
      const prevKey = isVerticalBar ? 'ArrowUp' : isRtl ? 'ArrowRight' : 'ArrowLeft';
      const openKey = isVerticalBar ? (isRtl ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown';

      if (event.key === nextKey) {
        event.preventDefault();
        menubar.focusAdjacentMenu(store.floatingId, 1, store.open);
        return;
      }
      if (event.key === prevKey) {
        event.preventDefault();
        menubar.focusAdjacentMenu(store.floatingId, -1, store.open);
        return;
      }
      if (event.key === 'Home') {
        event.preventDefault();
        menubar.focusAdjacentMenu(store.floatingId, 'first', store.open);
        return;
      }
      if (event.key === 'End') {
        event.preventDefault();
        menubar.focusAdjacentMenu(store.floatingId, 'last', store.open);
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
      return store.openChangeReason === REASONS.triggerPress
        ? (pressableTriggerOpenStateMapping.open?.(value) ?? null)
        : (triggerOpenStateMapping.open?.(value) ?? null);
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
    menubar && !store.nested
      ? disabled
        ? -1
        : menubar.isRovingActive(store.floatingId)
          ? 0
          : -1
      : undefined,
  );

  const renderProps = $derived([
    click().reference,
    hoverRef(),
    store.triggerInteractionProps,
    interactionTracker.triggerProps,
    {
      id,
      role: menubar ? 'menuitem' : undefined,
      tabindex: menubarTabIndex,
      'aria-haspopup': 'menu' as const,
      'aria-expanded': isActiveTrigger,
      'aria-controls': isActiveTrigger ? store.floatingId : undefined,
      [CLICK_TRIGGER_IDENTIFIER]: '',
      onmousedown,
      onfocus,
      onkeydown,
    },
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
