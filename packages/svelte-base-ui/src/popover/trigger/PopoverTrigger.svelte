<script lang="ts" generics="Payload = unknown">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/index.js';
  import {
    CLICK_TRIGGER_IDENTIFIER,
    createClick,
    createHoverReferenceInteraction,
    safePolygon,
  } from '../../floating/index.js';
  import { createOpenInteractionType } from '../../utils/popups/createOpenInteractionType.svelte.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { usePopoverRootContext } from '../root/PopoverRootContext.svelte.js';
  import type { PopoverStore } from '../store/PopoverStore.svelte.js';
  import type { PopoverTriggerProps, PopoverTriggerState } from '../types.js';

  const triggerStateAttributesMapping: StateAttributesMapping<PopoverTriggerState> = {
    open(value) {
      return value ? { 'data-popup-open': '', 'data-pressed': '' } : null;
    },
    disabled(value) {
      return value ? { 'data-disabled': '' } : null;
    },
  };

  let {
    id: idProp,
    disabled: disabledProp = false,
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

  let handleStoreVersion = $state(0);
  $effect.pre(() => {
    const h = handle;
    if (!h) {
      return undefined;
    }
    return h.subscribeStore(() => {
      untrack(() => {
        handleStoreVersion += 1;
      });
    });
  });

  const store = $derived.by<PopoverStore<Payload>>(() => {
    void handleStoreVersion;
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

  const disabled = $derived(disabledProp || store.disabled);
  const isActiveTrigger = $derived(
    store.open &&
      (store.activeTriggerId === id ||
        (store.activeTriggerElement != null && store.activeTriggerElement === triggerElement) ||
        (!handle && store.activeTriggerId == null && store.activeTriggerElement == null)),
  );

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

  // Sync hover config when this trigger is active or only trigger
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

  // Note: Interactions bind to the resolved store's floatingRootContext.
  // Because `store` can swap when a detached handle attaches, read via a getter-backed effect/wrapper.
  const initialStore = untrack(() => store);

  const click = createClick(initialStore.floatingRootContext, {
    enabled: () => !disabled && store === initialStore,
    stickIfOpen: () => openOnHover,
  });

  const hoverRef = createHoverReferenceInteraction(initialStore.floatingRootContext, {
    enabled: () => openOnHover && !disabled && store === initialStore,
    delay: () => ({ open: delay, close: closeDelay }),
    handleClose: () => safePolygon({ blockPointerEvents: false }),
    getTriggerElement: () => triggerElement,
    isActiveTrigger: () => isActiveTrigger || store.context.triggerElements.size <= 1,
  });

  // Fallback click handler when detached trigger's handle attaches after mount
  function handleDetachedClick(event: MouseEvent): void {
    if (store === initialStore || disabled) {
      return;
    }
    const nextOpen = !isActiveTrigger;
    store.setOpen(nextOpen, {
      reason: 'trigger-press',
      event,
      trigger: event.currentTarget as HTMLElement,
      cancel() {
        this.isCanceled = true;
      },
      allowPropagation() {
        this.isPropagationAllowed = true;
      },
      isCanceled: false,
      isPropagationAllowed: false,
    });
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
        if (triggerElement === node) {
          triggerElement = null;
        }
      });
    };
  };

  const componentState = $derived<PopoverTriggerState>({
    open: isActiveTrigger,
    disabled,
  });

  const renderProps = $derived([
    {
      id,
      'aria-haspopup': 'dialog' as const,
      'aria-expanded': isActiveTrigger,
      'aria-controls': isActiveTrigger ? store.floatingId : undefined,
      [CLICK_TRIGGER_IDENTIFIER]: '',
    },
    interactionTracker.triggerProps,
    store === initialStore ? click().reference : { onclick: handleDetachedClick },
    store === initialStore ? hoverRef() : undefined,
    restProps,
    getButtonProps,
  ]);
</script>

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
