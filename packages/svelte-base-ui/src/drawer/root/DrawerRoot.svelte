<script lang="ts" generics="Payload = unknown">
  import DialogRoot from '../../dialog/root/DialogRoot.svelte';
  import { createControllableState } from '../../internals/createControllableState.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import {
    setDrawerRootContext,
    useDrawerRootContext,
    type DrawerNestedSwipeProgressStore,
  } from '../DrawerContext.svelte.js';
  import type {
    DrawerRootChangeEventDetails,
    DrawerRootProps,
    DrawerSnapPoint,
    DrawerSnapPointChangeEventDetails,
  } from '../types.js';
  import DrawerProviderReporter from './DrawerProviderReporter.svelte';

  interface NestedSwipeProgressStore extends DrawerNestedSwipeProgressStore {
    set: (progress: number) => void;
  }

  function createNestedSwipeProgressStore(): NestedSwipeProgressStore {
    let progress = 0;
    const listeners = new Set<() => void>();

    return {
      getSnapshot: () => progress,
      set(nextProgress) {
        const resolved = Number.isFinite(nextProgress) ? nextProgress : 0;
        if (resolved === progress) {
          return;
        }

        progress = resolved;
        listeners.forEach((listener) => {
          listener();
        });
      },
      subscribe(listener) {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
    };
  }

  let {
    open = $bindable<boolean | undefined>(),
    defaultOpen = false,
    onOpenChange: onOpenChangeProp,
    onOpenChangeComplete,
    disablePointerDismissal = false,
    modal = true,
    handle,
    triggerId = $bindable<string | null | undefined>(),
    defaultTriggerId = null,
    swipeDirection = 'down',
    snapToSequentialPoints = false,
    snapPoints,
    snapPoint = $bindable<DrawerSnapPoint | null | undefined>(),
    defaultSnapPoint,
    onSnapPointChange,
    children: childrenProp,
  }: DrawerRootProps<Payload> = $props();

  const parentDrawerRootContext = useDrawerRootContext(true);

  const notifyParentSwipeProgressChange = parentDrawerRootContext?.onNestedSwipeProgressChange;
  const notifyParentFrontmostHeight = parentDrawerRootContext?.onNestedFrontmostHeightChange;
  const notifyParentSwipingChange = parentDrawerRootContext?.onNestedSwipingChange;
  const notifyParentHasNestedDrawer = parentDrawerRootContext?.onNestedDrawerPresenceChange;

  let popupHeight = $state(0);
  let frontmostHeight = $state(0);
  let hasNestedDrawer = $state(false);
  let nestedSwiping = $state(false);
  const nestedSwipeProgressStore = createNestedSwipeProgressStore();

  const resolvedDefaultSnapPoint = $derived<DrawerSnapPoint | null>(
    defaultSnapPoint !== undefined ? defaultSnapPoint : (snapPoints?.[0] ?? null),
  );

  const snapPointState = createControllableState<DrawerSnapPoint | null>({
    prop: () => snapPoint,
    onPropWrite: (next) => {
      snapPoint = next;
    },
    defaultValue: () => resolvedDefaultSnapPoint,
    name: 'Drawer',
    state: 'snapPoint',
  });

  let isNestedDrawerOpen = false;
  const swipeAreaActiveRef = { current: false };

  function setActiveSnapPoint(
    nextSnapPoint: DrawerSnapPoint | null,
    eventDetails?: DrawerSnapPointChangeEventDetails,
  ): void {
    const resolvedEventDetails = eventDetails ?? createChangeEventDetails(REASONS.none);

    onSnapPointChange?.(nextSnapPoint, resolvedEventDetails);

    if (resolvedEventDetails.isCanceled) {
      return;
    }

    snapPointState.set(nextSnapPoint);
  }

  const resolvedActiveSnapPoint = $derived.by<DrawerSnapPoint | null>(() => {
    const active = snapPointState.current;
    if (snapPointState.isControlled) {
      return active;
    }

    if (!snapPoints || snapPoints.length === 0) {
      return active;
    }

    if (active === null || !snapPoints.some((point) => Object.is(point, active))) {
      return resolvedDefaultSnapPoint;
    }

    return active;
  });

  function onPopupHeightChange(height: number): void {
    popupHeight = height;

    if (!isNestedDrawerOpen && height > 0) {
      frontmostHeight = height;
    }
  }

  function onNestedFrontmostHeightChange(height: number): void {
    if (height > 0) {
      isNestedDrawerOpen = true;
      frontmostHeight = height;
      return;
    }

    isNestedDrawerOpen = false;
    if (popupHeight > 0) {
      frontmostHeight = popupHeight;
    }
  }

  function onNestedDrawerPresenceChange(present: boolean): void {
    hasNestedDrawer = present;
  }

  function onNestedSwipeProgressChange(progress: number): void {
    nestedSwipeProgressStore.set(progress);
    notifyParentSwipeProgressChange?.(progress);
  }

  function onNestedSwipingChange(swiping: boolean): void {
    nestedSwiping = swiping;
    notifyParentSwipingChange?.(swiping);
  }

  function handleOpenChange(nextOpen: boolean, details: any): void {
    const eventDetails = details as DrawerRootChangeEventDetails;
    onOpenChangeProp?.(nextOpen, eventDetails);

    if (eventDetails.isCanceled) {
      return;
    }

    if (!nextOpen && snapPoints && snapPoints.length > 0) {
      setActiveSnapPoint(
        resolvedDefaultSnapPoint,
        createChangeEventDetails(
          eventDetails.reason,
          eventDetails.event,
          eventDetails.trigger as HTMLElement | undefined,
        ),
      );
    }
  }

  setDrawerRootContext({
    get swipeDirection() {
      return swipeDirection;
    },
    swipeAreaActiveRef,
    get snapToSequentialPoints() {
      return snapToSequentialPoints;
    },
    get snapPoints() {
      return snapPoints;
    },
    get activeSnapPoint() {
      return resolvedActiveSnapPoint;
    },
    setActiveSnapPoint,
    get frontmostHeight() {
      return frontmostHeight;
    },
    get popupHeight() {
      return popupHeight;
    },
    get hasNestedDrawer() {
      return hasNestedDrawer;
    },
    get nestedSwiping() {
      return nestedSwiping;
    },
    nestedSwipeProgressStore,
    onNestedDrawerPresenceChange,
    onPopupHeightChange,
    onNestedFrontmostHeightChange,
    onNestedSwipingChange,
    onNestedSwipeProgressChange,
    notifyParentFrontmostHeight,
    notifyParentSwipingChange,
    notifyParentSwipeProgressChange,
    notifyParentHasNestedDrawer,
  });

  let dialogRef: { close: () => void; unmount: () => void } | undefined;

  export function close(): void {
    dialogRef?.close();
  }

  export function unmount(): void {
    dialogRef?.unmount();
  }
</script>

<DialogRoot
  bind:this={dialogRef}
  bind:open
  {defaultOpen}
  onOpenChange={handleOpenChange}
  {onOpenChangeComplete}
  {disablePointerDismissal}
  {modal}
  {handle}
  bind:triggerId
  {defaultTriggerId}
  isDrawer={true}
>
  {#snippet children(arg)}
    <DrawerProviderReporter />
    {@render childrenProp?.(arg)}
  {/snippet}
</DialogRoot>
