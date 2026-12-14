<script lang="ts" generics="Payload = unknown">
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
    FocusGuard,
    safePolygon,
  } from '../../floating/index.js';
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
  const direction = useDirection();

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

  // Upstream MenuTrigger.tsx:290 always renders trigger focus guards while active & open
  const hasFocusGuards = $derived(isActiveTrigger);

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

  const interactionTracker = createOpenInteractionType(() => store.open);
  $effect.pre(() => {
    if (interactionTracker.openMethod != null) {
      store.openMethod = interactionTracker.openMethod;
    }
  });

  const click = createClick(() => store.floatingRootContext, {
    enabled: () => !disabled,
    event: () => (menubar ? 'click' : 'mousedown'),
    stickIfOpen: () => store.context.stickIfOpen,
  });

  function onmousedown(event: MouseEvent): void {
    if (disabled || event.button !== 0 || menubar) return;
    store.allowMouseUpTrigger = true;
    const doc = ownerDocument(triggerElement);
    doc.addEventListener(
      'mouseup',
      () => {
        // Clear on microtask so item onmouseup runs first
        queueMicrotask(() => {
          store.allowMouseUpTrigger = false;
        });
      },
      { once: true },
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
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!store.open) {
        store.setOpen(
          true,
          createChangeEventDetails(REASONS.listNavigation, event, triggerElement ?? undefined),
        );
      }
      queueMicrotask(() => {
        store.moveHighlight(event.key === 'ArrowDown' ? 'first' : 'last', true);
      });
      return;
    }

    if (menubar && !store.nested) {
      const isRtl = direction.current === 'rtl';
      const nextKey = menubar.orientation === 'horizontal' ? (isRtl ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown';
      const prevKey = menubar.orientation === 'horizontal' ? (isRtl ? 'ArrowRight' : 'ArrowLeft') : 'ArrowUp';
      if (event.key === nextKey) {
        event.preventDefault();
        menubar.focusAdjacentMenu(store.floatingId, 1, store.open);
      } else if (event.key === prevKey) {
        event.preventDefault();
        menubar.focusAdjacentMenu(store.floatingId, -1, store.open);
      } else if (event.key === 'Home') {
        event.preventDefault();
        menubar.focusAdjacentMenu(store.floatingId, 'first', store.open);
      } else if (event.key === 'End') {
        event.preventDefault();
        menubar.focusAdjacentMenu(store.floatingId, 'last', store.open);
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
