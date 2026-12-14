import { untrack } from 'svelte';
import { isHTMLElement } from '@floating-ui/utils/dom';
import { AnimationFrame } from '../../utils/animationFrame.svelte.js';
import { isDev } from '../../utils/env.js';
import { ownerDocument } from '../../utils/owner.js';
import { platform } from '../../utils/platform/index.js';
import {
  getMaxListIndex,
  getMinListIndex,
  getNextListIndex,
  isIndexOutOfListBounds,
  type DisabledIndices,
} from '../../internals/composite/composite.js';
import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
import { REASONS } from '../../internals/reasons.js';
import {
  useFloatingParentNodeId,
  useFloatingTree,
  type FloatingTreeStore,
} from '../FloatingTreeContext.svelte.js';
import type { ElementProps, FloatingRootContextInput } from '../types.js';
import { ARROW_DOWN, ARROW_LEFT, ARROW_RIGHT, ARROW_UP } from '../utils/constants.js';
import {
  activeElement,
  contains,
  getFloatingFocusElement,
  getTarget,
  isTypeableCombobox,
  isTypeableElement,
} from '../utils/element.js';
import { enqueueFocus } from '../utils/enqueueFocus.js';
import { isVirtualClick, isVirtualPointerEvent, stopEvent } from '../utils/event.js';
import { markEscapeEventHandled } from './createDismiss.svelte.js';
import type { ListGridNavigator } from './gridNavigation.js';

export type ListNavigationOrientation = 'vertical' | 'horizontal' | 'both';

// WebKit fires zero-delta `mousemove`/`pointermove` events when the list scrolls
// beneath a stationary pointer, moving the highlight during keyboard navigation.
// https://github.com/mui/base-ui/issues/4002
export function isStationaryWebKitPointer(event: MouseEvent | PointerEvent): boolean {
  return platform.engine.webkit && event.movementX === 0 && event.movementY === 0;
}

function doSwitch(
  orientation: ListNavigationOrientation | undefined,
  vertical: boolean,
  horizontal: boolean,
): boolean {
  switch (orientation) {
    case 'vertical':
      return vertical;
    case 'horizontal':
      return horizontal;
    default:
      return vertical || horizontal;
  }
}

export function isMainOrientationKey(
  key: string,
  orientation: ListNavigationOrientation | undefined,
): boolean {
  const vertical = key === ARROW_UP || key === ARROW_DOWN;
  const horizontal = key === ARROW_LEFT || key === ARROW_RIGHT;
  return doSwitch(orientation, vertical, horizontal);
}

export function isMainOrientationToEndKey(
  key: string,
  orientation: ListNavigationOrientation | undefined,
  rtl: boolean,
): boolean {
  const vertical = key === ARROW_DOWN;
  const horizontal = rtl ? key === ARROW_LEFT : key === ARROW_RIGHT;
  return (
    doSwitch(orientation, vertical, horizontal) || key === 'Enter' || key === ' ' || key === ''
  );
}

export function isCrossOrientationOpenKey(
  key: string,
  orientation: ListNavigationOrientation | undefined,
  rtl: boolean,
): boolean {
  const vertical = rtl ? key === ARROW_LEFT : key === ARROW_RIGHT;
  const horizontal = key === ARROW_DOWN;
  return doSwitch(orientation, vertical, horizontal);
}

export function isCrossOrientationCloseKey(
  key: string,
  orientation: ListNavigationOrientation | undefined,
  rtl: boolean,
  grid: boolean,
): boolean {
  const vertical = rtl ? key === ARROW_RIGHT : key === ARROW_LEFT;
  const horizontal = key === ARROW_UP;
  if (orientation === 'both' || (orientation === 'horizontal' && grid)) {
    return key === 'Escape';
  }
  return doSwitch(orientation, vertical, horizontal);
}

export interface CreateListNavigationOptions {
  /**
   * Returns an array of list item elements.
   */
  listRef: () => Array<HTMLElement | null>;
  /**
   * The index of the currently active (focused or highlighted) item, which may
   * or may not be selected.
   */
  activeIndex: () => number | null;
  /**
   * A callback that is called when the user navigates to a new active item,
   * passed in a new `activeIndex`.
   */
  onNavigate?: ((activeIndex: number | null, event: Event | undefined) => void) | undefined;
  /**
   * Whether the interaction is enabled, including all internal effects and event
   * handlers.
   * @default true
   */
  enabled?: () => boolean;
  /**
   * The currently selected item index, which may or may not be active.
   * @default null
   */
  selectedIndex?: () => number | null | undefined;
  /**
   * Whether to focus the item upon opening the floating element. `'auto'` infers
   * what to do based on the input type (keyboard vs. pointer), while a boolean
   * value will force the value.
   * @default 'auto'
   */
  focusItemOnOpen?: () => boolean | 'auto' | undefined;
  /**
   * Whether hovering an item synchronizes the focus.
   * @default true
   */
  focusItemOnHover?: () => boolean | undefined;
  /**
   * Whether pressing an arrow key on the navigation's main axis opens the
   * floating element.
   * @default true
   */
  openOnArrowKeyDown?: () => boolean | undefined;
  /**
   * By default elements with either a `disabled` or `aria-disabled` attribute
   * are skipped in the list navigation — however, this requires the items to
   * be rendered.
   * This option allows you to manually specify indices which should be disabled,
   * overriding the default logic.
   * For Windows-style select popups, where the menu does not open when
   * navigating via arrow keys, specify an empty array.
   * @default undefined
   */
  disabledIndices?: () => DisabledIndices | undefined;
  /**
   * Determines whether focus can escape the list, such that nothing is selected
   * after navigating beyond the boundary of the list. In some
   * autocomplete/combobox components, this may be desired, as screen
   * readers will return to the input.
   * `loopFocus` must be `true`.
   * @default false
   */
  allowEscape?: () => boolean | undefined;
  /**
   * Determines whether focus should loop around when navigating past the first
   * or last item.
   * @default false
   */
  loopFocus?: () => boolean | undefined;
  /**
   * If the list is nested within another one (e.g. a nested submenu), the
   * navigation semantics change.
   * @default false
   */
  nested?: () => boolean | undefined;
  /**
   * Allows specifying the orientation of the parent list, which is used to
   * determine the direction of the navigation.
   * This is useful when list navigation is used within a Composite,
   * as the interaction can't determine the orientation of the parent list automatically.
   */
  parentOrientation?: () => ListNavigationOrientation | undefined;
  /**
   * Whether the direction of the floating element's navigation is in RTL
   * layout.
   * @default false
   */
  rtl?: () => boolean | undefined;
  /**
   * Whether the focus is virtual (using `aria-activedescendant`).
   * Use this if you need focus to remain on the reference element
   * (such as an input), but allow arrow keys to navigate list items.
   * This is common in autocomplete listbox components.
   * Your virtually-focused list items must have a unique `id` set on them.
   * @default false
   */
  virtual?: () => boolean | undefined;
  /**
   * The orientation in which navigation occurs.
   * @default 'vertical'
   */
  orientation?: () => ListNavigationOrientation | undefined;
  /**
   * The orientation used to open the list from its trigger.
   * @default orientation
   */
  triggerOrientation?: () => ListNavigationOrientation | undefined;
  /**
   * The id of the root component.
   */
  id?: () => string | undefined;
  /**
   * Whether to clear the active index when the pointer leaves an item.
   * @default true
   */
  resetOnPointerLeave?: () => boolean | undefined;
  /**
   * External FloatingTree to use when the one provided by context can't be used.
   */
  externalTree?: FloatingTreeStore | undefined;
  /**
   * Focus target used when a nested list returns to a virtually focused parent.
   */
  nestedReturnFocus?: () => HTMLElement | null | undefined;
  /**
   * Computes two-dimensional list navigation for grid-capable consumers.
   */
  grid?: () => ListGridNavigator | null | undefined;
}

/**
 * Adds arrow key-based navigation of a list of items, either using real DOM
 * focus or virtual focus.
 * @see https://floating-ui.com/docs/useListNavigation
 */
export function createListNavigation(
  storeInput: FloatingRootContextInput,
  options: CreateListNavigationOptions,
): () => ElementProps {
  const getStore = typeof storeInput === 'function' ? storeInput : () => storeInput;

  const parentId = useFloatingParentNodeId();
  const tree = useFloatingTree(options.externalTree);

  let focusItemOnOpenRef: boolean | 'auto' = untrack(() => options.focusItemOnOpen?.() ?? 'auto');
  let indexRef: number = untrack(() => options.selectedIndex?.() ?? -1);
  let keyRef: string | null = null;
  let isPointerModalityRef = true;

  let previousMountedRef = untrack(() => !!getStore().floatingElement);
  let previousOpenRef = untrack(() => getStore().open);
  let forceSyncFocusRef = false;
  let forceScrollIntoViewRef = false;
  let cancelQueuedFocusRef: (() => void) | null = null;

  const focusFrame = AnimationFrame.create();
  const waitForListPopulatedFrame = AnimationFrame.create();

  if (isDev()) {
    $effect(() => {
      const allowEscape = options.allowEscape?.() ?? false;
      const loopFocus = options.loopFocus?.() ?? false;
      const virtual = options.virtual?.() ?? false;
      const orientation = options.orientation?.() ?? 'vertical';
      const isGrid = options.grid?.() != null;

      if (allowEscape) {
        if (!loopFocus) {
          console.warn('`createListNavigation` looping must be enabled to allow escaping.');
        }

        if (!virtual) {
          console.warn('`createListNavigation` must be virtual to allow escaping.');
        }
      }

      if (orientation === 'vertical' && isGrid) {
        console.warn(
          'In grid list navigation mode, the `orientation` should',
          'be either "horizontal" or "both".',
        );
      }
    });
  }

  $effect(() => {
    return () => {
      focusFrame.cancel();
      waitForListPopulatedFrame.cancel();
      cancelQueuedFocusRef?.();
      cancelQueuedFocusRef = null;
    };
  });

  function onNavigate(event?: Event): void {
    options.onNavigate?.(indexRef === -1 ? null : indexRef, event);
  }

  function focusItem(): void {
    // Synchronous navigation must also supersede any deferred focus from an earlier update.
    focusFrame.cancel();

    const virtual = untrack(() => options.virtual?.() ?? false);
    const list = untrack(() => options.listRef());

    function runFocus(itemEl: HTMLElement): void {
      if (!virtual) {
        cancelQueuedFocusRef = enqueueFocus(itemEl, {
          sync: forceSyncFocusRef,
          preventScroll: true,
        });
      }
    }

    const initialItem = list[indexRef];
    const forceScrollIntoView = forceScrollIntoViewRef;

    if (initialItem) {
      runFocus(initialItem);
    }

    const scheduler = forceSyncFocusRef
      ? (callback: () => void) => callback()
      : (callback: () => void) => focusFrame.request(callback);

    scheduler(() => {
      const currentList = untrack(() => options.listRef());
      const waitedItem = currentList[indexRef] || initialItem;

      if (!waitedItem) {
        return;
      }

      if (!initialItem) {
        runFocus(waitedItem);
      }

      const shouldScrollIntoView = forceScrollIntoView || !isPointerModalityRef;

      if (shouldScrollIntoView) {
        // JSDOM doesn't support `.scrollIntoView()` but it's widely supported
        // by all browsers.
        waitedItem.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
      }
    });
  }

  $effect.pre(() => {
    const store = getStore();
    const orientation = options.orientation?.() ?? 'vertical';
    store.context.dataRef.current.orientation = orientation;
  });

  $effect.pre(() => {
    const store = getStore();
    const enabled = options.enabled?.() ?? true;
    const dataRef = store.context.dataRef;
    if (!enabled) {
      return undefined;
    }

    dataRef.current.__onListNavigationKeyDown = handleFloatingKeyDown;
    return () => {
      if (dataRef.current.__onListNavigationKeyDown === handleFloatingKeyDown) {
        dataRef.current.__onListNavigationKeyDown = undefined;
      }
    };
  });

  $effect(() => {
    const open = getStore().open;
    const focusItemOnOpen = options.focusItemOnOpen?.() ?? 'auto';
    if (!open) {
      keyRef = null;
    }
    // Explicit values can change with the opening interaction. Keep an inferred 'auto' value
    // from the trigger event, but apply a boolean before the initial highlight is synchronized.
    if (!open || focusItemOnOpen !== 'auto') {
      focusItemOnOpenRef = focusItemOnOpen;
    }
  });

  // Sync `selectedIndex` to be the `activeIndex` upon opening the floating
  // element. Also, reset `activeIndex` upon closing the floating element.
  $effect(() => {
    const store = getStore();
    const enabled = options.enabled?.() ?? true;
    const open = store.open;
    const floatingElement = store.floatingElement;
    const selectedIndex = options.selectedIndex?.() ?? null;

    if (!enabled) {
      return;
    }

    if (open && floatingElement) {
      indexRef = selectedIndex ?? -1;
      if (focusItemOnOpenRef && selectedIndex != null) {
        // Regardless of the pointer modality, we want to ensure the selected
        // item comes into view when the floating element is opened.
        forceScrollIntoViewRef = true;
        untrack(() => onNavigate());
      }
    } else if (
      previousMountedRef &&
      (previousOpenRef || indexRef !== -1 || untrack(() => options.activeIndex()) != null)
    ) {
      // Reset the active index when the list is no longer open and mounted (closing or
      // unmounting).
      indexRef = -1;
      untrack(() => onNavigate());
    }
  });

  // Sync `activeIndex` to be the focused item while the floating element is
  // open.
  $effect(() => {
    const store = getStore();
    const enabled = options.enabled?.() ?? true;
    const open = store.open;
    const floatingElement = store.floatingElement;
    const activeIndex = options.activeIndex();
    const nested = options.nested?.() ?? false;
    const list = options.listRef();
    const orientation = options.orientation?.() ?? 'vertical';
    const triggerOrientation = options.triggerOrientation?.() ?? orientation;
    const rtl = options.rtl?.() ?? false;

    if (!enabled) {
      return undefined;
    }
    if (!open) {
      forceSyncFocusRef = false;
      return undefined;
    }
    if (!floatingElement) {
      return undefined;
    }

    let cancelled = false;

    if (activeIndex == null) {
      forceSyncFocusRef = false;

      if (untrack(() => options.selectedIndex?.() ?? null) != null) {
        return undefined;
      }

      // Reset while the floating element was open (e.g. the list changed).
      if (previousMountedRef) {
        indexRef = -1;
        untrack(() => focusItem());
      }

      // Initial sync.
      if (
        (!previousOpenRef || !previousMountedRef) &&
        focusItemOnOpenRef &&
        (keyRef != null || (focusItemOnOpenRef === true && keyRef == null))
      ) {
        let runs = 0;
        const waitForListPopulated = () => {
          if (cancelled) {
            return;
          }
          const currentList = untrack(() => options.listRef());
          if (currentList[0] == null) {
            // Avoid letting the browser paint if possible on the first try,
            // otherwise use rAF. Don't try more than twice, since something
            // is wrong otherwise.
            if (runs < 2) {
              const scheduler = runs
                ? (callback: () => void) => waitForListPopulatedFrame.request(callback)
                : queueMicrotask;
              scheduler(waitForListPopulated);
            }
            runs += 1;
          } else {
            // Initially focus the first non-disabled item. `disabledIndices` is deliberately
            // omitted here so attribute-disabled items (`disabled`/`aria-disabled`) are skipped
            // on open even when the consumer passes an empty `disabledIndices` array. Passing it
            // would regress that behavior (see mui/base-ui#2604).
            // The key came from the trigger, so it is read on the trigger's orientation.
            indexRef =
              keyRef == null ||
              isMainOrientationToEndKey(keyRef, triggerOrientation, rtl) ||
              nested
                ? getMinListIndex(currentList)
                : getMaxListIndex(currentList);
            keyRef = null;
            untrack(() => onNavigate());
          }
        };

        waitForListPopulated();
      }
    } else if (!isIndexOutOfListBounds(list, activeIndex)) {
      indexRef = activeIndex;
      untrack(() => focusItem());
      forceScrollIntoViewRef = false;
    }

    return () => {
      cancelled = true;
      waitForListPopulatedFrame.cancel();
    };
  });

  // Ensure the parent floating element has focus when a nested child closes
  // to allow arrow key navigation to work after the pointer leaves the child.
  $effect(() => {
    const store = getStore();
    const enabled = options.enabled?.() ?? true;
    const floatingElement = store.floatingElement;
    const domReferenceElement = store.domReferenceElement;
    const virtual = options.virtual?.() ?? false;

    if (!enabled || floatingElement || !tree || virtual || !previousMountedRef) {
      return;
    }

    const nodes = tree.nodes;
    const parent = nodes.find((node) => node.id === parentId)?.context?.elements.floating;
    // `floatingElement` is null here (see the guard above), so resolve the owner document from an
    // in-DOM element for realm-safety (shadow DOM/iframes): the reference element, falling back to
    // the parent floating element when the reference is virtual (`domReferenceElement` is null).
    const activeEl = activeElement(ownerDocument(domReferenceElement ?? parent ?? null));
    const treeContainsActiveEl = nodes.some(
      (node) => node.context && contains(node.context.elements.floating, activeEl),
    );

    if (parent && !treeContainsActiveEl && isPointerModalityRef) {
      parent.focus({ preventScroll: true });
    }
  });

  $effect(() => {
    const store = getStore();
    previousOpenRef = store.open;
    previousMountedRef = !!store.floatingElement;
  });

  function syncCurrentTarget(event: Event): void {
    if (!getStore().open) {
      return;
    }

    const list = options.listRef();
    const activeIndex = options.activeIndex();
    const index = list.indexOf(event.currentTarget as HTMLElement);
    if (index !== -1 && (indexRef !== index || activeIndex !== index)) {
      indexRef = index;
      onNavigate(event);
    }
  }

  function getParentOrientation(): ListNavigationOrientation | undefined {
    return (
      options.parentOrientation?.() ??
      (tree?.nodes.find((node) => node.id === parentId)?.context?.dataRef?.current
        .orientation as ListNavigationOrientation | undefined)
    );
  }

  function getMinEnabledIndex(): number {
    return getMinListIndex(options.listRef(), options.disabledIndices?.());
  }

  function commonOnKeyDown(
    event: KeyboardEvent,
    currentTargetOverride?: HTMLElement | null,
  ): boolean {
    isPointerModalityRef = false;
    forceSyncFocusRef = true;

    // When composing a character, Chrome fires ArrowDown twice. Firefox/Safari
    // don't appear to suffer from this. `event.isComposing` is avoided due to
    // Safari not supporting it properly (although it's not needed in the first
    // place for Safari, just avoiding any possible issues).
    if (event.which === 229) {
      return true;
    }

    const store = getStore();
    const open = store.open;
    const floatingFocusElement = getFloatingFocusElement(store.floatingElement);
    const currentTarget =
      currentTargetOverride !== undefined
        ? currentTargetOverride
        : (event.currentTarget as HTMLElement | null);

    // If the floating element is animating out, ignore navigation. Otherwise,
    // the `activeIndex` gets set to 0 despite not being open so the next time
    // the user ArrowDowns, the first item won't be focused.
    if (!open && currentTarget === floatingFocusElement) {
      return true;
    }

    const nested = options.nested?.() ?? false;
    const orientation = options.orientation?.() ?? 'vertical';
    const rtl = options.rtl?.() ?? false;
    const virtual = options.virtual?.() ?? false;
    const loopFocus = options.loopFocus?.() ?? false;
    const allowEscape = options.allowEscape?.() ?? false;
    const disabledIndices = options.disabledIndices?.();
    const navigateGrid = options.grid?.() ?? null;
    const isGrid = navigateGrid != null;
    const list = options.listRef();
    const activeIndex = options.activeIndex();
    const domReferenceElement = store.domReferenceElement;
    const typeableComboboxReference = isTypeableCombobox(domReferenceElement);

    if (nested && isCrossOrientationCloseKey(event.key, orientation, rtl, isGrid)) {
      let stopped = false;
      // If the nested list's close key is also the parent navigation key,
      // let the parent navigate. Otherwise, stop propagating the event.
      if (!isMainOrientationKey(event.key, getParentOrientation())) {
        stopEvent(event);
        if (event.key === 'Escape') {
          markEscapeEventHandled(event);
        }
        stopped = true;
      }

      store.setOpen(false, createChangeEventDetails(REASONS.listNavigation, event));

      const returnElement = options.nestedReturnFocus?.() ?? domReferenceElement;
      if (isHTMLElement(returnElement)) {
        returnElement.focus();
      }

      return stopped;
    }

    // The consumer owns `activeIndex` and may decline a navigation this hook proposed, such as a
    // virtual list keeping its highlight when the reference is refocused. Declining produces no
    // re-render, so reconcile here: otherwise the cursor drifts from the rendered highlight and
    // this key moves from the wrong position.
    if (
      activeIndex != null &&
      activeIndex !== indexRef &&
      !isIndexOutOfListBounds(list, activeIndex)
    ) {
      indexRef = activeIndex;
    }

    const currentIndex = indexRef;
    const minIndex = getMinListIndex(list, disabledIndices);
    const maxIndex = getMaxListIndex(list, disabledIndices);

    let stopped = false;

    if (!typeableComboboxReference) {
      if (event.key === 'Home') {
        stopEvent(event);
        stopped = true;
        indexRef = minIndex;
        onNavigate(event);
      }

      if (event.key === 'End') {
        stopEvent(event);
        stopped = true;
        indexRef = maxIndex;
        onNavigate(event);
      }
    }

    // Grid navigation is injected by grid-capable consumers so non-grid
    // consumers (menu, select) tree-shake the grid helpers out.
    if (navigateGrid != null) {
      const index = navigateGrid(
        event,
        indexRef,
        list,
        orientation,
        loopFocus,
        rtl,
        disabledIndices,
        minIndex,
        maxIndex,
      );

      // The grid navigator returns the unchanged index for keys it does not handle, and
      // reporting that as a navigation would re-emit the current highlight on every keydown.
      if (index != null && index !== indexRef) {
        indexRef = index;
        onNavigate(event);
      }

      if (orientation === 'both') {
        return stopped || event.defaultPrevented;
      }
    }

    if (isMainOrientationKey(event.key, orientation)) {
      stopEvent(event);

      // Reset the index if no item is focused. Focus can also rest on a container inside the
      // popup, such as a list that holds the `menu` role. Keys bubbling from a portaled nested
      // popup are not in this popup's DOM, so they navigate from the current index.
      const focusedElement = activeElement(ownerDocument(currentTarget));
      if (
        open &&
        !virtual &&
        contains(currentTarget, focusedElement) &&
        !list.some((itemEl) => itemEl != null && contains(itemEl, focusedElement))
      ) {
        indexRef = isMainOrientationToEndKey(event.key, orientation, rtl) ? minIndex : maxIndex;
        onNavigate(event);
        // The boundary item may already be highlighted, so `activeIndex` won't change and the
        // effect that moves focus to the highlighted item won't run.
        if (activeIndex === indexRef) {
          focusItem();
        }
        return true;
      }

      const { index, wrapped } = getNextListIndex(list, currentIndex, {
        decrement: !isMainOrientationToEndKey(event.key, orientation, rtl),
        loopFocus,
        allowEscape,
        disabledIndices,
        minIndex,
        maxIndex,
      });
      if (wrapped) {
        // Give time for virtualizers to update the listRef.
        forceSyncFocusRef = false;
      }
      indexRef = index;

      onNavigate(event);
      return true;
    }

    return stopped || event.defaultPrevented;
  }

  function handleFloatingKeyDown(
    event: KeyboardEvent,
    currentTargetOverride?: HTMLElement | null,
  ): void {
    const store = getStore();
    const virtual = options.virtual?.() ?? false;
    // Close submenu on Shift+Tab
    if (event.key === 'Tab' && event.shiftKey && store.open && !virtual) {
      // If the event originated from within a nested element (e.g., a Dialog opened from
      // within the menu), don't close the menu. The nested element has its own focus
      // management and should handle the Tab key.
      const target = getTarget(event) as Element | null;
      const floatingFocusEl = getFloatingFocusElement(store.floatingElement);
      if (target && !contains(floatingFocusEl, target)) {
        return;
      }

      stopEvent(event);
      const details = createChangeEventDetails(REASONS.focusOut, event);
      store.setOpen(false, details);

      const returnElement = options.nestedReturnFocus?.() ?? store.domReferenceElement;
      if (!details.isCanceled && isHTMLElement(returnElement)) {
        returnElement.focus();
      }

      return;
    }

    const stopped = commonOnKeyDown(event, currentTargetOverride);

    // Native DOM events do not bubble across `<FloatingPortal>` boundaries.
    // When a nested portaled list leaves a key unhandled (or closes on a key
    // that is also the parent's main navigation key), forward it to the parent
    // list navigation handler in the FloatingTree.
    if (!stopped && (options.nested?.() ?? false) && tree && parentId != null) {
      const parentNode = tree.nodes.find((node) => node.id === parentId);
      const parentFloating = parentNode?.context?.elements.floating;
      const parentHandler = parentNode?.context?.dataRef?.current.__onListNavigationKeyDown as
        | ((ev: KeyboardEvent, targetOverride?: HTMLElement | null) => void)
        | undefined;
      if (parentHandler && parentFloating && !contains(parentFloating, store.floatingElement)) {
        parentHandler(event, parentFloating);
      }
    }
  }

  const item: Record<string, any> = {
    onfocus(event: FocusEvent) {
      forceSyncFocusRef = true;
      syncCurrentTarget(event);
    },
    onclick(event: MouseEvent) {
      // Safari. Skipped under virtual focus, which must keep real focus on the reference.
      const virtual = options.virtual?.() ?? false;
      if (!virtual) {
        (event.currentTarget as HTMLElement | null)?.focus({ preventScroll: true });
      }
    },
    onmousemove(event: MouseEvent) {
      if (isStationaryWebKitPointer(event)) {
        return;
      }
      forceSyncFocusRef = true;
      forceScrollIntoViewRef = false;
      if (options.focusItemOnHover?.() ?? true) {
        syncCurrentTarget(event);
      }
    },
    onpointerleave(event: PointerEvent) {
      const store = getStore();
      if (!store.open || !isPointerModalityRef || event.pointerType === 'touch') {
        return;
      }

      forceSyncFocusRef = true;

      const relatedTarget = event.relatedTarget as HTMLElement | null;
      const focusItemOnHover = options.focusItemOnHover?.() ?? true;
      const list = options.listRef();

      if (!focusItemOnHover || list.includes(relatedTarget)) {
        return;
      }

      if (!(options.resetOnPointerLeave?.() ?? true)) {
        return;
      }

      cancelQueuedFocusRef?.();
      cancelQueuedFocusRef = null;

      indexRef = -1;
      onNavigate(event);

      const virtual = options.virtual?.() ?? false;
      if (!virtual) {
        const floatingFocusEl = getFloatingFocusElement(store.floatingElement);
        const activeEl = activeElement(ownerDocument(floatingFocusEl));
        if (floatingFocusEl && contains(floatingFocusEl, activeEl)) {
          floatingFocusEl.focus({ preventScroll: true });
        }
      }
    },
  };

  const ariaActiveDescendantProp = $derived.by(() => {
    const virtual = options.virtual?.() ?? false;
    const open = getStore().open;
    const activeIndex = options.activeIndex();
    const id = options.id?.();
    if (virtual && open && activeIndex != null) {
      return {
        'aria-activedescendant': `${id}-${activeIndex}`,
      };
    }
    return undefined;
  });

  const floatingBase: Record<string, any> = {
    onkeydown(event: KeyboardEvent) {
      handleFloatingKeyDown(event);
    },
    onpointermove(event: PointerEvent) {
      if (isStationaryWebKitPointer(event)) {
        return;
      }
      isPointerModalityRef = true;
    },
  };

  const floating = $derived.by(() => {
    const typeableComboboxReference = isTypeableCombobox(getStore().domReferenceElement);
    if (!typeableComboboxReference && ariaActiveDescendantProp) {
      return {
        ...ariaActiveDescendantProp,
        ...floatingBase,
      };
    }
    return floatingBase;
  });

  function openOnNavigationKeyDown(event: KeyboardEvent): void {
    getStore().setOpen(
      true,
      createChangeEventDetails(
        REASONS.listNavigation,
        event,
        event.currentTarget as HTMLElement,
      ),
    );
  }

  function checkVirtualMouse(event: MouseEvent | PointerEvent): void {
    const focusItemOnOpen = options.focusItemOnOpen?.() ?? 'auto';
    const virtual = options.virtual?.() ?? false;
    if (focusItemOnOpen === 'auto' && isVirtualClick(event)) {
      focusItemOnOpenRef = !virtual;
    }
  }

  function checkVirtualPointer(event: PointerEvent): void {
    const focusItemOnOpen = options.focusItemOnOpen?.() ?? 'auto';
    // `pointerdown` fires first, reset the state then perform the checks.
    focusItemOnOpenRef = focusItemOnOpen;
    if (focusItemOnOpen === 'auto' && isVirtualPointerEvent(event)) {
      focusItemOnOpenRef = true;
    }
  }

  const trigger: Record<string, any> = {
    onkeydown(event: KeyboardEvent) {
      const store = getStore();
      const currentOpen = store.open;
      isPointerModalityRef = false;

      const orientation = options.orientation?.() ?? 'vertical';
      const triggerOrientation = options.triggerOrientation?.() ?? orientation;
      const rtl = options.rtl?.() ?? false;
      const nested = options.nested?.() ?? false;
      const virtual = options.virtual?.() ?? false;
      const openOnArrowKeyDown = options.openOnArrowKeyDown?.() ?? true;

      const isArrowKey = event.key.startsWith('Arrow');
      const isParentCrossOpenKey = isCrossOrientationOpenKey(
        event.key,
        getParentOrientation(),
        rtl,
      );
      const isMainKey = isMainOrientationKey(
        event.key,
        currentOpen ? orientation : triggerOrientation,
      );
      const isNavigationKey =
        (nested ? isParentCrossOpenKey : isMainKey) ||
        event.key === 'Enter' ||
        event.key.trim() === '';

      if (virtual && currentOpen && (!nested || isTypeableElement(event.currentTarget))) {
        commonOnKeyDown(event);
        return;
      }

      // If a floating element should not open on arrow key down, avoid
      // setting `activeIndex` while it's closed.
      if (!currentOpen && !openOnArrowKeyDown && isArrowKey) {
        return;
      }

      if (isNavigationKey) {
        const isParentMainKey = isMainOrientationKey(event.key, getParentOrientation());
        keyRef = nested && isParentMainKey ? null : event.key;
      }

      if (nested) {
        if (isParentCrossOpenKey) {
          stopEvent(event);

          if (currentOpen) {
            indexRef = getMinEnabledIndex();
            onNavigate(event);
            if (virtual) {
              getFloatingFocusElement(store.floatingElement)?.focus();
            }
          } else {
            openOnNavigationKeyDown(event);
          }
        }

        return;
      }

      if (isMainKey) {
        const selectedIndex = options.selectedIndex?.() ?? null;
        if (selectedIndex != null) {
          indexRef = selectedIndex;
        }

        stopEvent(event);

        if (!currentOpen && openOnArrowKeyDown) {
          openOnNavigationKeyDown(event);
        } else {
          commonOnKeyDown(event);
        }

        if (currentOpen) {
          onNavigate(event);
        }
      }
    },
    onfocus(event: FocusEvent) {
      if (event.target !== event.currentTarget) {
        return;
      }

      const virtual = options.virtual?.() ?? false;
      if (getStore().open && !virtual) {
        indexRef = -1;
        onNavigate(event);
      }
    },
    onpointerdown: checkVirtualPointer,
    onpointerenter: checkVirtualPointer,
    onmousedown: checkVirtualMouse,
    onclick: checkVirtualMouse,
  };

  const reference = $derived.by(() => {
    if (ariaActiveDescendantProp) {
      return {
        ...ariaActiveDescendantProp,
        ...trigger,
      };
    }
    return trigger;
  });

  return () => ((options.enabled?.() ?? true) ? { reference, floating, item, trigger } : {});
}
