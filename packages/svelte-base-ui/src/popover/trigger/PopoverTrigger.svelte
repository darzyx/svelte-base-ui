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
      'Base UI: <Popover.Trigger> must be rendered inside <Popover.Root> or given a `handle` prop.',
    );
  });

  let triggerElement = $state.raw<HTMLElement | null>(null);

  const isActiveTrigger = $derived(
    store.open &&
      (store.activeTriggerId === id ||
        (store.activeTriggerElement != null && store.activeTriggerElement === triggerElement) ||
        (!handle && store.activeTriggerId == null && store.activeTriggerElement == null)),
  );

  const isPressOpenedByThisTrigger = $derived(
    store.openChangeReason === REASONS.triggerPress && isActiveTrigger,
  );

  const isTouchPressOpen = $derived(
    openOnHover && store.openMethod === 'touch' && store.openChangeReason === REASONS.triggerPress,
  );

  const hasFocusGuards = $derived(isActiveTrigger && !store.focusManagerModal);

  // Register trigger element + payload with the active store (migrates automatically when handle attaches)
  $effect.pre(() => {
    const el = triggerElement;
    if (!el) {
      return undefined;
    }
    return store.registerTrigger(id, el, untrack(() => payload));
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

  const interactionTracker = createOpenInteractionType(() => store.open);

  $effect.pre(() => {
    if (interactionTracker.openMethod != null) {
      store.openMethod = interactionTracker.openMethod;
    }
  });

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
    });
    const cleanBtn = buttonAttachment(node);
    return () => {
      cleanBtn?.();
      untrack(() => {
        if (triggerElement === node) {
          triggerElement = null;
        }
      });
    };
  };

  let beforeGuardEl = $state.raw<HTMLSpanElement | null>(null);
  let afterGuardEl = $state.raw<HTMLSpanElement | null>(null);

  $effect.pre(() => {
    store.context.beforeTriggerFocusGuardEl = beforeGuardEl;
  });

  $effect.pre(() => {
    store.context.triggerFocusTargetEl = afterGuardEl;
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
