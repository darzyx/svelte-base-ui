<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { COMPOSITE_KEYS } from '../../internals/composite/composite.js';
  import { createOpenChangeComplete } from '../../internals/createOpenChangeComplete.svelte.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { FloatingFocusManager } from '../../floating/index.js';
  import { popupTransitionStateMapping } from '../../utils/popupStateMapping.js';
  import { FOCUSABLE_POPUP_PROPS } from '../../utils/popups/popupHelpers.js';
  import { isDev } from '../../utils/env.js';
  import { error } from '../../utils/log.js';
  import { useDialogPortalContext } from '../../dialog/portal/DialogPortalContext.svelte.js';
  import { useDialogRootContext } from '../../dialog/root/DialogRootContext.svelte.js';
  import {
    useDrawerRootContext,
    useDrawerViewportContext,
  } from '../DrawerContext.svelte.js';
  import {
    createDrawerSnapPoints,
    getSnapPointSwipeMovement,
  } from '../root/createDrawerSnapPoints.svelte.js';
  import {
    DRAWER_FRONTMOST_HEIGHT_VAR,
    DRAWER_HEIGHT_VAR,
    DRAWER_NESTED_DRAWERS_VAR,
    DRAWER_SNAP_POINT_OFFSET_VAR,
    DRAWER_SWIPE_MOVEMENT_X_VAR,
    DRAWER_SWIPE_MOVEMENT_Y_VAR,
    DRAWER_SWIPE_PROGRESS_VAR,
    DRAWER_SWIPE_STRENGTH_VAR,
  } from '../utils/constants.js';
  import type { DrawerPopupProps, DrawerPopupState } from '../types.js';

  let drawerSwipeVarsRegistered = false;

  function removeCSSVariableInheritance(): void {
    if (drawerSwipeVarsRegistered) {
      return;
    }

    if (typeof CSS !== 'undefined' && 'registerProperty' in CSS) {
      [
        DRAWER_SWIPE_MOVEMENT_X_VAR,
        DRAWER_SWIPE_MOVEMENT_Y_VAR,
        DRAWER_SNAP_POINT_OFFSET_VAR,
      ].forEach((name) => {
        try {
          CSS.registerProperty({
            name,
            syntax: '<length>',
            inherits: false,
            initialValue: '0px',
          });
        } catch {
          /* ignore already-registered */
        }
      });

      [
        {
          name: DRAWER_SWIPE_PROGRESS_VAR,
          initialValue: '0',
        },
        {
          name: DRAWER_SWIPE_STRENGTH_VAR,
          initialValue: '1',
        },
      ].forEach(({ name, initialValue }) => {
        try {
          CSS.registerProperty({
            name,
            syntax: '<number>',
            inherits: false,
            initialValue,
          });
        } catch {
          /* ignore already-registered */
        }
      });
    }

    drawerSwipeVarsRegistered = true;
  }

  const stateAttributesMapping: StateAttributesMapping<DrawerPopupState> = {
    ...popupTransitionStateMapping,
    expanded(value) {
      return value ? { 'data-expanded': '' } : null;
    },
    nestedDrawerOpen(value) {
      return value ? { 'data-nested-drawer-open': '' } : null;
    },
    nestedDrawerSwiping(value) {
      return value ? { 'data-nested-drawer-swiping': '' } : null;
    },
    swipeDirection(value) {
      return { 'data-swipe-direction': value };
    },
    swiping(value) {
      return value ? { 'data-swiping': '' } : null;
    },
  };

  let {
    initialFocus,
    finalFocus = true,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: DrawerPopupProps = $props();

  const store = useDialogRootContext();
  const drawer = useDrawerRootContext();
  const swipe = useDrawerViewportContext();
  useDialogPortalContext();
  const snapPointsState = createDrawerSnapPoints();

  const nestedDrawerOpen = $derived(store.nestedOpenDrawerCount > 0);
  const swiping = $derived(swipe?.swiping ?? false);
  const swipeStrength = $derived(swipe?.swipeStrength ?? null);

  let popupElement = $state.raw<HTMLElement | null>(null);
  let popupHeight = $state(0);
  let popupHeightRef = 0;

  if (isDev()) {
    $effect(() => {
      if (swipe) {
        return;
      }

      error(
        '<Drawer.Popup> expected to be rendered within <Drawer.Viewport>. Omitting the ' +
          'viewport disables drawer swipe handling and touch scroll locking. Wrap ' +
          '<Drawer.Popup> in <Drawer.Viewport>.',
      );
    });
  }

  function measureHeight(): void {
    const el = popupElement;
    if (!el) {
      return;
    }

    const offsetHeight = el.offsetHeight;

    if (
      popupHeightRef > 0 &&
      drawer.frontmostHeight > popupHeightRef &&
      offsetHeight > popupHeightRef
    ) {
      return;
    }

    const keepHeightWhileNested = popupHeightRef > 0 && drawer.hasNestedDrawer;
    if (keepHeightWhileNested) {
      const oldHeight = popupHeightRef;
      popupHeight = oldHeight;
      drawer.onPopupHeightChange(oldHeight);
      return;
    }

    const nextHeight = offsetHeight;
    if (nextHeight === popupHeightRef) {
      return;
    }

    popupHeightRef = nextHeight;
    popupHeight = nextHeight;
    drawer.onPopupHeightChange(nextHeight);
  }

  $effect.pre(() => {
    const _mounted = store.mounted;
    const _nestedDrawerOpen = nestedDrawerOpen;
    const el = popupElement;
    void _nestedDrawerOpen;

    if (!_mounted) {
      untrack(() => {
        popupHeightRef = 0;
        popupHeight = 0;
        drawer.onPopupHeightChange(0);
      });
      return undefined;
    }

    if (!el) {
      return undefined;
    }

    untrack(() => {
      removeCSSVariableInheritance();
      measureHeight();
    });

    if (typeof ResizeObserver !== 'function') {
      return undefined;
    }

    const resizeObserver = new ResizeObserver(measureHeight);
    resizeObserver.observe(el);
    return () => {
      resizeObserver.disconnect();
    };
  });

  $effect.pre(() => {
    const el = popupElement;
    const nestedSwipeProgressStore = drawer.nestedSwipeProgressStore;
    const syncNestedSwipeProgress = () => {
      const currentEl = popupElement;
      if (!currentEl) {
        return;
      }

      const progress = nestedSwipeProgressStore.getSnapshot();
      if (progress > 0) {
        currentEl.style.setProperty(DRAWER_SWIPE_PROGRESS_VAR, `${progress}`);
      } else {
        currentEl.style.setProperty(DRAWER_SWIPE_PROGRESS_VAR, '0');
      }
    };

    syncNestedSwipeProgress();
    const unsubscribe = nestedSwipeProgressStore.subscribe(syncNestedSwipeProgress);

    return () => {
      unsubscribe();
      if (el) {
        el.style.setProperty(DRAWER_SWIPE_PROGRESS_VAR, '0');
      }
    };
  });

  $effect.pre(() => {
    if (!store.open) {
      return undefined;
    }

    drawer.notifyParentFrontmostHeight?.(drawer.frontmostHeight);

    return () => {
      drawer.notifyParentFrontmostHeight?.(0);
    };
  });

  $effect.pre(() => {
    const notify = drawer.notifyParentHasNestedDrawer;
    if (!notify) {
      return undefined;
    }

    const present = store.open || store.transitionStatus === 'ending';
    notify(present);

    return () => {
      notify(false);
    };
  });

  createOpenChangeComplete({
    enabled: () => store.open,
    open: () => store.open,
    getElement: () => popupElement,
    onComplete() {
      if (store.open) {
        store.context.onOpenChangeComplete?.(true);
      }
    },
  });

  const resolvedInitialFocus = $derived(
    initialFocus === undefined ? () => popupElement : initialFocus,
  );

  const popupAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      popupElement = node;
      store.setPopupElement(node);
    });
    return () => {
      untrack(() => {
        if (popupElement === node) {
          popupElement = null;
          store.setPopupElement(null);
        }
      });
    };
  };

  $effect.pre(() => {
    const customId = typeof restProps.id === 'string' ? restProps.id : undefined;
    store.setPopupId(customId);
    return () => {
      store.setPopupId(undefined);
    };
  });

  const componentState = $derived<DrawerPopupState>({
    open: store.open,
    nested: store.nested,
    transitionStatus: store.transitionStatus,
    expanded: snapPointsState.activeSnapPoint === 1,
    nestedDrawerOpen,
    nestedDrawerSwiping: drawer.nestedSwiping,
    swipeDirection: drawer.swipeDirection,
    swiping,
  });

  const popupHeightCssVarValue = $derived.by(() => {
    const shouldUseAutoHeight = !drawer.hasNestedDrawer && store.transitionStatus !== 'ending';
    if (popupHeight && !shouldUseAutoHeight) {
      return `${popupHeight}px`;
    }
    return undefined;
  });

  const shouldApplySnapPoints = $derived(
    Boolean(
      snapPointsState.snapPoints &&
        snapPointsState.snapPoints.length > 0 &&
        (drawer.swipeDirection === 'down' || drawer.swipeDirection === 'up'),
    ),
  );

  const snapPointOffsetValue = $derived.by<number | null>(() => {
    const offset = snapPointsState.activeSnapPointOffset;
    if (shouldApplySnapPoints && offset !== null) {
      return drawer.swipeDirection === 'up' ? -offset : offset;
    }
    return null;
  });

  const resolvedDragStyles = $derived.by<Record<string, string | undefined>>(() => {
    const _swiping = swiping;
    let dragStyles: Record<string, string | undefined> = swipe ? swipe.getDragStyles() : {};
    if (shouldApplySnapPoints && drawer.swipeDirection === 'down') {
      const baseOffset = snapPointsState.activeSnapPointOffset ?? 0;
      const movementValue = Number.parseFloat(String(dragStyles[DRAWER_SWIPE_MOVEMENT_Y_VAR]));

      if (_swiping && Number.isFinite(movementValue)) {
        dragStyles = {
          ...dragStyles,
          transform: undefined,
          [DRAWER_SWIPE_MOVEMENT_Y_VAR]: `${getSnapPointSwipeMovement(baseOffset, movementValue)}px`,
        };
      } else {
        dragStyles = {
          ...dragStyles,
          transform: undefined,
        };
      }
    }
    return dragStyles;
  });

  const renderProps = $derived([
    store.floatingInteractionProps,
    {
      id: store.floatingId,
      role: store.role,
      'aria-labelledby': store.titleElementId,
      'aria-describedby': store.descriptionElementId,
      ...FOCUSABLE_POPUP_PROPS,
      hidden: !store.mounted,
      onkeydown(event: KeyboardEvent) {
        if (COMPOSITE_KEYS.has(event.key)) {
          event.stopPropagation();
        }
      },
      onclickcapture() {
        store.markAncestorsInsideTree();
      },
      onmousedowncapture() {
        store.markAncestorsInsideTree();
      },
      onpointerdowncapture() {
        store.markAncestorsInsideTree();
      },
      style: {
        ...resolvedDragStyles,
        [DRAWER_SWIPE_PROGRESS_VAR]: '0',
        [DRAWER_NESTED_DRAWERS_VAR]: String(store.nestedOpenDrawerCount),
        [DRAWER_HEIGHT_VAR]: popupHeightCssVarValue,
        [DRAWER_SNAP_POINT_OFFSET_VAR]:
          typeof snapPointOffsetValue === 'number' ? `${snapPointOffsetValue}px` : '0px',
        [DRAWER_FRONTMOST_HEIGHT_VAR]: drawer.frontmostHeight
          ? `${drawer.frontmostHeight}px`
          : undefined,
        [DRAWER_SWIPE_STRENGTH_VAR]:
          typeof swipeStrength === 'number' && Number.isFinite(swipeStrength) && swipeStrength > 0
            ? `${swipeStrength}`
            : '1',
      },
    },
    restProps,
  ]);
</script>

<FloatingFocusManager
  context={store.floatingRootContext}
  openInteractionType={store.openMethod}
  disabled={!store.mounted}
  closeOnFocusOut={!store.disablePointerDismissal}
  initialFocus={resolvedInitialFocus}
  returnFocus={finalFocus}
  modal={store.modal !== false}
  restoreFocus="popup"
>
  <Render
    defaultTagName="div"
    {render}
    state={componentState}
    {stateAttributesMapping}
    class={classProp}
    style={styleProp}
    bind:ref
    attachment={popupAttachment}
    props={renderProps}
  >
    {@render children?.()}
  </Render>
</FloatingFocusManager>
