<script lang="ts" generics="Payload = unknown">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/index.js';
  import { REASONS } from '../../internals/reasons.js';
  import {
    CLICK_TRIGGER_IDENTIFIER,
    createClick,
    createHoverReferenceInteraction,
    FocusGuard,
    safePolygon,
  } from '../../floating/index.js';
  import { createOpenInteractionType } from '../../utils/popups/createOpenInteractionType.svelte.js';
  import { createTriggerFocusGuards } from '../../utils/popups/createTriggerFocusGuards.js';
  import {
    pressableTriggerOpenStateMapping,
    triggerOpenStateMapping,
  } from '../../utils/popupStateMapping.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { usePopoverRootContext } from '../root/PopoverRootContext.svelte.js';
  import type { PopoverStore } from '../store/PopoverStore.svelte.js';
  import type { PopoverTriggerProps, PopoverTriggerState } from '../types.js';

  let {
    id: idProp,
    disabled = false,
    nativeButton = true,
    openOnHover = false,
    delay = 300,
    closeDelay = 0,
    handle,
    payload,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: PopoverTriggerProps<Payload> = $props();

  const generatedId = $props.id();
  const id = $derived(idProp ?? generatedId);

  const contextStore = usePopoverRootContext<Payload>(true);

  const store = $derived.by<PopoverStore<Payload>>(() => {
    if (handle) {
      return handle.store;
    }
    if (contextStore) {
      return contextStore;
    }
    throw new Error(
      'Base UI: <Popover.Trigger> must be either used within a <Popover.Root> component or provided with a handle.',
    );
  });

  let triggerElement = $state.raw<HTMLElement | null>(null);

  const isActiveTrigger = $derived(
    store.open &&
      (store.activeTriggerId === id ||
        (store.activeTriggerElement != null && store.activeTriggerElement === triggerElement) ||
        (!handle &&
          store.activeTriggerId == null &&
          store.activeTriggerElement == null &&
          store.triggerCount <= 1)),
  );

  const isPressOpenedByThisTrigger = $derived(
    store.openChangeReason === REASONS.triggerPress && isActiveTrigger,
  );

  const isTouchPressOpen = $derived(
    openOnHover && store.openMethod === 'touch' && store.openChangeReason === REASONS.triggerPress,
  );

  // A hover-opened popover disables its focus manager, so there's nothing for the guards to
  // forward focus to; native tab order applies instead.
  const hasFocusGuards = $derived(
    isActiveTrigger && !store.focusManagerModal && store.openChangeReason !== REASONS.triggerHover,
  );

  // Register trigger element + payload with the active store (migrates automatically when handle attaches)
  let registeredEntry: {
    store: PopoverStore<Payload>;
    id: string;
    el: HTMLElement;
    cleanup: () => void;
  } | null = null;

  function syncTriggerRegistration(
    nextStore: PopoverStore<Payload>,
    nextId: string,
    nextEl: HTMLElement | null,
  ): void {
    if (
      registeredEntry &&
      registeredEntry.store === nextStore &&
      registeredEntry.id === nextId &&
      registeredEntry.el === nextEl
    ) {
      return;
    }
    if (registeredEntry) {
      registeredEntry.cleanup();
      registeredEntry = null;
    }
    if (nextEl) {
      const cleanup = nextStore.registerTrigger(
        nextId,
        nextEl,
        untrack(() => payload),
      );
      registeredEntry = { store: nextStore, id: nextId, el: nextEl, cleanup };
    }
  }

  $effect.pre(() => {
    const currentStore = store;
    const currentId = id;
    const currentEl = triggerElement;
    syncTriggerRegistration(currentStore, currentId, currentEl);
    return () => {
      if (registeredEntry && (registeredEntry.store !== store || registeredEntry.id !== id)) {
        registeredEntry.cleanup();
        registeredEntry = null;
      }
    };
  });

  $effect(() => {
    return () => {
      if (registeredEntry) {
        registeredEntry.cleanup();
        registeredEntry = null;
      }
    };
  });

  $effect.pre(() => {
    store.updateTriggerPayload(id, payload);
  });

  // Sync trigger data (disabled, openOnHover, closeDelay) when active or sole trigger
  $effect.pre(() => {
    if (isActiveTrigger || store.context.triggerElements.size <= 1) {
      store.setDisabled(disabled);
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

  // Getter-backed floating interactions work identically for inline and detached triggers
  const click = createClick(() => store.floatingRootContext, {
    enabled: () => !disabled,
    stickIfOpen: () => store.context.stickIfOpen,
  });

  const hoverRef = createHoverReferenceInteraction(() => store.floatingRootContext, {
    enabled: () => !disabled && openOnHover && !isTouchPressOpen,
    mouseOnly: () => true,
    move: () => false,
    handleClose: () => safePolygon(),
    restMs: () => delay,
    delay: () => ({ close: closeDelay }),
    getTriggerElement: () => triggerElement,
    isActiveTrigger: () => isActiveTrigger || store.context.triggerElements.size <= 1,
    isClosing: () => store.transitionStatus === 'ending',
  });

  const { handlePreFocusGuardFocus, handleFocusTargetFocus } = createTriggerFocusGuards(
    () => store,
    () => triggerElement,
  );

  const { getButtonProps, buttonAttachment } = createButton({
    disabled: () => disabled,
    native: () => nativeButton,
  });

  const triggerAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      triggerElement = node;
      syncTriggerRegistration(store, id, node);
    });
    const cleanBtn = buttonAttachment(node);
    return () => {
      cleanBtn?.();
      untrack(() => {
        if (registeredEntry?.el === node) {
          registeredEntry.cleanup();
          registeredEntry = null;
        }
        if (triggerElement === node) {
          triggerElement = null;
        }
      });
    };
  };

  let beforeGuardEl = $state.raw<HTMLSpanElement | null>(null);
  let afterGuardEl = $state.raw<HTMLSpanElement | null>(null);

  $effect.pre(() => {
    if (hasFocusGuards) {
      store.context.beforeTriggerFocusGuardEl = beforeGuardEl;
      return () => {
        if (store.context.beforeTriggerFocusGuardEl === beforeGuardEl) {
          store.context.beforeTriggerFocusGuardEl = null;
        }
      };
    }
    return undefined;
  });

  $effect.pre(() => {
    if (hasFocusGuards) {
      store.context.triggerFocusTargetEl = afterGuardEl;
      return () => {
        if (store.context.triggerFocusTargetEl === afterGuardEl) {
          store.context.triggerFocusTargetEl = null;
        }
      };
    }
    return undefined;
  });

  const triggerStateAttributesMapping: StateAttributesMapping<PopoverTriggerState> = {
    open(value) {
      if (isPressOpenedByThisTrigger) {
        return pressableTriggerOpenStateMapping.open?.(value) ?? null;
      }
      return triggerOpenStateMapping.open?.(value) ?? null;
    },
    disabled(value) {
      return value ? { 'data-disabled': '' } : null;
    },
  };

  const componentState = $derived<PopoverTriggerState>({
    open: isActiveTrigger,
    disabled,
  });

  const renderProps = $derived([
    click().reference,
    hoverRef(),
    store.triggerInteractionProps,
    interactionTracker.triggerProps,
    {
      id,
      'aria-haspopup': 'dialog' as const,
      'aria-expanded': isActiveTrigger,
      'aria-controls': isActiveTrigger ? store.floatingId : undefined,
      [CLICK_TRIGGER_IDENTIFIER]: '',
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
  stateAttributesMapping={triggerStateAttributesMapping}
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
