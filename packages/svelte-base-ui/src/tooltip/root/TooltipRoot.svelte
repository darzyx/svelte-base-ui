<script lang="ts" generics="Payload = unknown">
  import { untrack } from 'svelte';
  import { createControllableState } from '../../internals/createControllableState.svelte.js';
  import { createUnmountAfterClose } from '../../internals/createUnmountAfterClose.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import {
    createClientPoint,
    createDismiss,
    createFloatingNodeId,
    FloatingNode,
    useFloatingTree,
  } from '../../floating/index.js';
  import { mergePropsN } from '../../merge-props/index.js';
  import { TooltipStore } from '../store/TooltipStore.svelte.js';
  import { setTooltipRootContext } from './TooltipContext.svelte.js';
  import type {
    TooltipInstantType,
    TooltipRootChangeEventDetails,
    TooltipRootProps,
  } from '../types.js';

  let {
    open = $bindable<boolean | undefined>(),
    defaultOpen = false,
    onOpenChange: onOpenChangeProp,
    onOpenChangeComplete,
    disabled = false,
    disableHoverablePopup = false,
    trackCursorAxis = 'none',
    handle,
    triggerId = $bindable<string | null | undefined>(),
    defaultTriggerId = null,
    children,
  }: TooltipRootProps<Payload> = $props();

  const generatedId = $props.id();
  const existingTree = useFloatingTree();

  const openState = createControllableState<boolean>({
    prop: () => open,
    onPropWrite: (next) => {
      open = next;
    },
    defaultValue: () => defaultOpen,
    name: 'Tooltip',
    state: 'open',
  });

  const triggerIdState = createControllableState<string | null>({
    prop: () => triggerId,
    onPropWrite: (next) => {
      triggerId = next;
    },
    defaultValue: () => defaultTriggerId,
    name: 'Tooltip',
    state: 'triggerId',
  });

  const isEffectiveOpen = (): boolean => !disabled && openState.current;

  let unmountLifecycle: ReturnType<typeof createUnmountAfterClose>;

  const store = new TooltipStore<Payload>({
    open: isEffectiveOpen,
    mounted: () => unmountLifecycle.mounted,
    transitionStatus: () => unmountLifecycle.transitionStatus,
    disabled: () => disabled,
    disableHoverablePopup: () => disableHoverablePopup,
    trackCursorAxis: () => trackCursorAxis,
    floatingId: () => generatedId,
    initialTriggerId: untrack(() => triggerIdState.current),
    onOpenChange(nextOpen: boolean, eventDetails: TooltipRootChangeEventDetails) {
      onOpenChangeProp?.(nextOpen, eventDetails);
    },
    commitOpen(nextOpen: boolean) {
      openState.set(nextOpen);
    },
    onOpenChangeComplete(next) {
      onOpenChangeComplete?.(next);
    },
    onForceUnmount() {
      unmountLifecycle.forceUnmount();
    },
    onActiveTriggerChange(nextId) {
      triggerIdState.set(nextId);
    },
  });

  unmountLifecycle = createUnmountAfterClose({
    open: isEffectiveOpen,
    getElement: () => store.popupElement,
    preventUnmountOnClose: () => store.preventUnmountingOnClose,
    setPreventUnmountOnClose: (val) => store.setPreventUnmountingOnClose(val),
    onUnmount() {
      store.clearAfterUnmount();
      onOpenChangeComplete?.(false);
    },
  });

  // Sync floating elements when mounted (handles keepMounted)
  $effect.pre(() => {
    if (!unmountLifecycle.mounted) {
      return;
    }
    if (store.positionerElement) {
      store.floatingRootContext.setFloatingElement(store.positionerElement);
    }
    if (store.activeTriggerElement) {
      store.floatingRootContext.setDomReferenceElement(store.activeTriggerElement);
    }
  });

  $effect.pre(() => {
    store.syncOpen(isEffectiveOpen());
    store.applyOpenProp(openState.isControlled ? open : undefined);
  });

  $effect.pre(() => {
    if (openState.current && disabled) {
      store.setOpen(false, createChangeEventDetails(REASONS.disabled));
    }
  });

  $effect.pre(() => {
    const currentId = triggerIdState.current;
    if (currentId !== untrack(() => store.activeTriggerId)) {
      store.setActiveTriggerById(currentId);
    }
  });

  $effect.pre(() => {
    void isEffectiveOpen();
    void store.activeTriggerId;
    store.syncImplicitActiveTrigger();
  });

  $effect.pre(() => {
    const h = handle;
    if (!h) {
      return undefined;
    }
    return h.attachStore(store);
  });

  let previousInstantType: TooltipInstantType | null = null;
  $effect.pre(() => {
    const ts = unmountLifecycle.transitionStatus;
    const reason = store.lastOpenChangeReason;
    const isInstantPhase = store.isInstantPhase;
    if ((ts === 'ending' && reason === REASONS.none) || (ts !== 'ending' && isInstantPhase)) {
      if (store.instantType !== 'delay') {
        previousInstantType = store.instantType;
      }
      store.setInstantType('delay');
    } else if (previousInstantType !== null) {
      store.setInstantType(previousInstantType);
      previousInstantType = null;
    }
  });

  const dismiss = createDismiss(store.floatingRootContext, {
    enabled: () => !disabled,
    referencePress: () => store.closeOnClick,
  });

  const clientPoint = createClientPoint(store.floatingRootContext, {
    enabled: () => !disabled && trackCursorAxis !== 'none',
    axis: () => (trackCursorAxis === 'none' ? 'both' : trackCursorAxis),
  });

  $effect.pre(() => {
    store.setTriggerInteractionProps(mergePropsN([clientPoint().reference, dismiss().reference]));
    store.setFloatingInteractionProps(dismiss().floating ?? {});
  });

  const nodeId = createFloatingNodeId(`${generatedId}-node`);

  setTooltipRootContext(store);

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
  {@render children?.({ payload: store.payload })}
{/if}
