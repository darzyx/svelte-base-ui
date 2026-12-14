<script lang="ts" generics="Payload = unknown">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import {
    createFocus,
    createHoverReferenceInteraction,
    getDelayGroupContext,
    safePolygon,
    TRIGGER_DISABLED_ATTR,
  } from '../../floating/index.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { useTooltipRootContext } from '../root/TooltipContext.svelte.js';
  import type { TooltipStore } from '../store/TooltipStore.svelte.js';
  import type { TooltipTriggerProps, TooltipTriggerState } from '../types.js';

  const OPEN_DELAY = 600;

  const triggerStateMapping: StateAttributesMapping<TooltipTriggerState> = {
    open(value) {
      return value ? { 'data-popup-open': '' } : null;
    },
  };

  let {
    id: idProp,
    delay: delayProp,
    closeDelay: closeDelayProp,
    disabled: disabledProp = false,
    handle,
    payload,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: TooltipTriggerProps<Payload> = $props();

  const generatedId = $props.id();
  const id = $derived(idProp ?? generatedId);

  const contextStore = useTooltipRootContext<Payload>(true);
  const delayGroup = getDelayGroupContext();

  const store = $derived.by<TooltipStore<Payload>>(() => {
    if (handle) {
      return handle.store;
    }
    if (contextStore) {
      return contextStore;
    }
    throw new Error(
      'Base UI: <Tooltip.Trigger> must be rendered inside <Tooltip.Root> or given a `handle` prop.',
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

  function resolveDelay(): { open: number; close: number } {
    const groupDelay = delayGroup.hasProvider ? delayGroup.delayRef.current : undefined;
    const groupOpen = typeof groupDelay === 'number' ? groupDelay : groupDelay?.open;
    const groupClose = typeof groupDelay === 'number' ? groupDelay : groupDelay?.close;
    return {
      open: delayProp ?? groupOpen ?? OPEN_DELAY,
      close: closeDelayProp ?? groupClose ?? 0,
    };
  }

  $effect.pre(() => {
    if (isActiveTrigger || store.context.triggerElements.size <= 1) {
      store.setCloseDelay(resolveDelay().close);
    }
  });

  const hoverRef = createHoverReferenceInteraction(() => store.floatingRootContext, {
    enabled: () => !disabled,
    move: () => false,
    delay: () => resolveDelay,
    handleClose: () => (store.disableHoverablePopup ? null : safePolygon()),
    getTriggerElement: () => triggerElement,
    isActiveTrigger: () => isActiveTrigger || store.context.triggerElements.size <= 1,
    mouseOnly: () => true,
  });

  const focus = createFocus(() => store.floatingRootContext, {
    enabled: () => !disabled,
  });

  const triggerAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      triggerElement = node;
    });
    return () => {
      untrack(() => {
        if (triggerElement === node) {
          triggerElement = null;
        }
      });
    };
  };

  const componentState = $derived<TooltipTriggerState>({
    open: isActiveTrigger,
  });

  const renderProps = $derived([
    {
      id,
      'aria-describedby': isActiveTrigger ? store.floatingId : undefined,
      [TRIGGER_DISABLED_ATTR]: disabled ? '' : undefined,
    },
    store.triggerInteractionProps,
    hoverRef(),
    focus().reference,
    restProps,
  ]);
</script>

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
