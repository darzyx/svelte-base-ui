<script lang="ts" generics="Payload = unknown">
  import { untrack } from 'svelte';
  import DialogRoot from '../../dialog/root/DialogRoot.svelte';
  import { createControllableState } from '../../internals/createControllableState.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import {
    setDrawerRootContext,
    useDrawerProviderContext,
    useDrawerRootContext,
  } from '../DrawerContext.svelte.js';
  import type {
    DrawerRootChangeEventDetails,
    DrawerRootProps,
    DrawerSnapPoint,
    DrawerSnapPointChangeEventDetails,
  } from '../types.js';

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
    children,
  }: DrawerRootProps<Payload> = $props();

  const providerContext = useDrawerProviderContext();
  const parentDrawer = useDrawerRootContext(true);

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

  let swiping = $state(false);
  let swipeProgress = $state(0);
  let popupHeight = $state(0);
  let frontmostHeight = $state(0);
  let hasNestedDrawer = $state(false);
  let isNestedDrawerOpen = false;
  let internalOpen = $state(untrack(() => open ?? defaultOpen));

  $effect.pre(() => {
    if (open !== undefined) {
      internalOpen = open;
    }
  });

  $effect.pre(() => {
    if (!internalOpen) {
      return undefined;
    }
    const cleanups: Array<() => void> = [];
    if (providerContext) {
      cleanups.push(providerContext.registerActiveDrawer());
    }
    if (parentDrawer) {
      parentDrawer.onNestedDrawerPresenceChange(true);
      cleanups.push(() => {
        parentDrawer.onNestedDrawerPresenceChange(false);
        parentDrawer.onNestedFrontmostHeightChange(0);
      });
    }
    return () => {
      for (const c of cleanups) {
        c();
      }
    };
  });

  function setActiveSnapPoint(
    next: DrawerSnapPoint | null,
    eventDetails?: DrawerSnapPointChangeEventDetails,
  ): void {
    const resolved = eventDetails ?? createChangeEventDetails(REASONS.none);
    onSnapPointChange?.(next, resolved);
    if (resolved.isCanceled) {
      return;
    }
    snapPointState.set(next);
  }

  function handleOpenChange(nextOpen: boolean, details: any): void {
    onOpenChangeProp?.(nextOpen, details as DrawerRootChangeEventDetails);
    if (details.isCanceled) {
      return;
    }
    internalOpen = nextOpen;
    if (!nextOpen && snapPoints && snapPoints.length > 0) {
      setActiveSnapPoint(resolvedDefaultSnapPoint);
    }
  }

  setDrawerRootContext({
    get swipeDirection() {
      return swipeDirection;
    },
    get swiping() {
      return swiping;
    },
    get swipeProgress() {
      return swipeProgress;
    },
    get snapPoints() {
      return snapPoints;
    },
    get activeSnapPoint() {
      return snapPointState.current;
    },
    get snapToSequentialPoints() {
      return snapToSequentialPoints;
    },
    get popupHeight() {
      return popupHeight;
    },
    get frontmostHeight() {
      return frontmostHeight;
    },
    get hasNestedDrawer() {
      return hasNestedDrawer;
    },
    setSwiping(val) {
      swiping = val;
    },
    setSwipeProgress(progress) {
      swipeProgress = progress;
      providerContext?.setSwipeProgress(progress);
      parentDrawer?.onNestedSwipeProgressChange(progress);
    },
    setActiveSnapPoint,
    onPopupHeightChange(height) {
      popupHeight = height;
      if (!isNestedDrawerOpen && height > 0) {
        frontmostHeight = height;
        parentDrawer?.onNestedFrontmostHeightChange(height);
      }
    },
    onNestedFrontmostHeightChange(height) {
      if (height > 0) {
        isNestedDrawerOpen = true;
        frontmostHeight = height;
        return;
      }
      isNestedDrawerOpen = false;
      if (popupHeight > 0) {
        frontmostHeight = popupHeight;
      }
    },
    onNestedDrawerPresenceChange(present) {
      hasNestedDrawer = present;
    },
    onNestedSwipeProgressChange(progress) {
      swipeProgress = progress;
    },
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
  {children}
/>
