<script lang="ts" generics="Payload = unknown">
  import { untrack } from 'svelte';
  import { createControllableState } from '../../internals/createControllableState.svelte.js';
  import { createUnmountAfterClose } from '../../internals/createUnmountAfterClose.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { createDismiss, useFloatingParentNodeId } from '../../floating/index.js';
  import { PreviewCardStore } from '../store/PreviewCardStore.svelte.js';
  import { setPreviewCardRootContext } from './PreviewCardContext.svelte.js';
  import type { PreviewCardRootChangeEventDetails, PreviewCardRootProps } from '../types.js';

  let {
    open = $bindable<boolean | undefined>(),
    defaultOpen = false,
    onOpenChange: onOpenChangeProp,
    onOpenChangeComplete,
    handle,
    triggerId = $bindable<string | null | undefined>(),
    defaultTriggerId = null,
    children,
  }: PreviewCardRootProps<Payload> = $props();

  const generatedId = $props.id();
  const nested = useFloatingParentNodeId() != null;

  const openState = createControllableState<boolean>({
    prop: () => open,
    onPropWrite: (next) => {
      open = next;
    },
    defaultValue: () => defaultOpen,
    name: 'PreviewCard',
    state: 'open',
  });

  const triggerIdState = createControllableState<string | null>({
    prop: () => triggerId,
    onPropWrite: (next) => {
      triggerId = next;
    },
    defaultValue: () => defaultTriggerId,
    name: 'PreviewCard',
    state: 'triggerId',
  });

  let unmountLifecycle: ReturnType<typeof createUnmountAfterClose>;

  const store = new PreviewCardStore<Payload>({
    open: () => openState.current,
    mounted: () => unmountLifecycle.mounted,
    transitionStatus: () => unmountLifecycle.transitionStatus,
    floatingId: () => generatedId,
    nested,
    initialTriggerId: untrack(() => triggerIdState.current),
    onOpenChange(nextOpen: boolean, eventDetails: PreviewCardRootChangeEventDetails) {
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
    open: () => openState.current,
    getElement: () => store.popupElement,
    preventUnmountOnClose: () => store.preventUnmountingOnClose,
    setPreventUnmountOnClose: (val) => store.setPreventUnmountingOnClose(val),
    onUnmount() {
      store.clearAfterUnmount();
      onOpenChangeComplete?.(false);
    },
  });

  $effect.pre(() => {
    store.applyOpenProp(openState.isControlled ? open : undefined);
  });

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
    const currentId = triggerIdState.current;
    if (currentId !== untrack(() => store.activeTriggerId)) {
      store.setActiveTriggerById(currentId);
    }
  });

  $effect.pre(() => {
    void openState.current;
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

  const dismiss = createDismiss(store.floatingRootContext);

  $effect.pre(() => {
    store.setTriggerInteractionProps(dismiss().reference ?? {});
    store.setFloatingInteractionProps(dismiss().floating ?? {});
  });

  setPreviewCardRootContext(store);

  export function close(): void {
    store.setOpen(false, createChangeEventDetails(REASONS.imperativeAction));
  }

  export function unmount(): void {
    unmountLifecycle.forceUnmount();
  }
</script>

{@render children?.({ payload: store.payload })}
