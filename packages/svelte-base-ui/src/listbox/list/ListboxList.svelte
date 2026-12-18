<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import type { BaseUIEvent } from '../../types/index.js';
  import { Render } from '../../use-render/index.js';
  import { makeEventPreventable } from '../../merge-props/index.js';
  import { platform } from '../../utils/platform/index.js';
  import { activeElement, contains } from '../../utils/shadowDom.js';
  import { isEventFromCurrentTarget } from '../../floating/utils/element.js';
  import { useDirection } from '../../internals/direction-context/index.js';
  import { TYPEAHEAD_RESET_MS } from '../../internals/constants.js';
  import { CompositeList } from '../../internals/composite/index.js';
  import { useListboxRootContext } from '../root/ListboxRootContext.svelte.js';
  import { createListTypeahead } from '../utils/createListTypeahead.svelte.js';
  import { resolveListKeyCommand } from '../utils/listKeyCommand.js';
  import type { RenderedItem } from '../utils/renderedItems.js';
  import type { ListboxListProps, ListboxListState } from '../types.js';

  const KEYS_THAT_KEEP_TYPING = new Set(['Shift', 'CapsLock', 'AltGraph', 'Dead']);

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: ListboxListProps = $props();

  const store = useListboxRootContext();
  const direction = useDirection();
  const { elementsRef } = store.context;

  let matchedItem: HTMLElement | null = null;
  let itemSyncTick = $state(0);
  let lastSyncedValue: any[] | undefined = undefined;

  // Typeahead, like Select and Menu: keys typed in quick succession build one search, which resets
  // after a pause, and typing the same letter again cycles through the items that start with it.
  const typeahead = createListTypeahead({
    getLabel: (index) => store.getLabelAt(index),
    getCount: () => store.getCount(),
    elementsRef,
    getActiveIndex: () => store.state.activeIndex,
    resetMs: TYPEAHEAD_RESET_MS,
    onMatch(index, event) {
      event.preventDefault();
      matchedItem = elementsRef.current[index] ?? null;
      const details = store.navigateToItem(index, event);
      matchedItem = null;
      if (!details?.isPropagationAllowed) {
        event.stopPropagation();
      }
    },
  });

  $effect.pre(() => {
    if (store.disabled) {
      typeahead.endSession();
    }
  });

  store.context.requestItemSync = () => {
    itemSyncTick += 1;
  };

  store.context.finishPreventedKeyDown = () => {
    store.context.pointerPressed = false;
    typeahead.endSession();
  };

  function syncActiveItem(map?: Map<Element, RenderedItem & { index: number }>): void {
    lastSyncedValue = store.value;
    store.syncRenderedItems(map);
  }

  // Attachment created once per instance. Its nested `$effect`s run inside `<CompositeList>`,
  // guaranteeing that `flushItemChanges` runs AFTER `CompositeList` reconciles mounts/unmounts.
  const listAttachment: Attachment<HTMLDivElement> = (node) => {
    untrack(() => {
      store.setListElement(node);
    });

    $effect(() => {
      const currentValue = store.value;
      if (currentValue !== lastSyncedValue) {
        lastSyncedValue = currentValue;
        untrack(() => {
          store.syncRenderedItems();
        });
      }
    });

    $effect(() => {
      void itemSyncTick;
      untrack(() => {
        store.flushItemChanges();
      });
    });

    return () => {
      untrack(() => {
        if (store.listElement === node) {
          store.setListElement(null);
        }
      });
    };
  };

  function isTypeaheadKey(event: KeyboardEvent): boolean {
    return (
      event.key.length === 1 &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      (event.key !== ' ' || (!event.shiftKey && typeahead.isTyping()))
    );
  }

  function handleLeaveList(event: FocusEvent): void {
    const currentTarget = event.currentTarget as HTMLElement | null;
    if (
      !currentTarget ||
      !isEventFromCurrentTarget(event) ||
      contains(currentTarget, event.relatedTarget as Element | null)
    ) {
      return;
    }
    // Detaching a focused item in real browsers dispatches `focusout` with a disconnected target
    // before Svelte runs the item's teardown (`itemUnmounting`). Let `itemUnmounting` transfer
    // focus to the list instead of treating it as focus leaving the list.
    if (event.target instanceof Node && !event.target.isConnected) {
      return;
    }
    store.context.pointerPressed = false;
    typeahead.endSession();
    store.leaveList(
      {
        // Focus left the list itself, which no item took it from.
        unhighlight: event.target === currentTarget,
        // When the window loses focus, the document keeps its focused element, which gets focus
        // back with the window, so the tab stop stays where it is.
        resetTabStop: !contains(currentTarget, activeElement(currentTarget)),
      },
      event,
    );
  }

  function handleKeyDown(event: BaseUIEvent<KeyboardEvent>): void {
    if (store.disabled || !isEventFromCurrentTarget(event)) {
      return;
    }

    store.context.pointerPressed = false;

    // A handler passed to an item or the list can call `preventBaseUIHandler()` to use a key
    // for something else. An item's own button does the same for Enter and Space.
    const prevented = event.baseUIHandlerPrevented === true;

    if (!prevented && isTypeaheadKey(event)) {
      typeahead.onKeyDown(event);
    } else if (prevented || !KEYS_THAT_KEEP_TYPING.has(event.key)) {
      typeahead.endSession();
    }

    const command = resolveListKeyCommand(event, {
      orientation: store.orientation,
      rtl: direction.current === 'rtl',
      currentIndex: store.state.activeIndex,
      count: store.getCount(),
      multiple: store.multiple,
      activateOnFocus: store.activateOnFocus,
      mac: platform.os.mac,
    });
    if (command && !prevented) {
      event.preventDefault();
      store.runKeyCommand(command, event);
    }
  }

  const componentState = $derived<ListboxListState>({
    disabled: store.disabled,
    orientation: store.orientation,
  });

  const defaultProps = $derived<Record<PropertyKey, any>>({
    id: store.id ? `${store.id}-list` : undefined,
    role: 'listbox',
    'aria-labelledby': store.labelId,
    'aria-multiselectable': store.multiple ? 'true' : undefined,
    'aria-disabled': store.disabled ? 'true' : undefined,
    'aria-orientation': store.orientation,
    // Keep this explicit even when disabled. Browsers can make a scrollable list a tab stop.
    tabindex: -1,
    onkeydowncapture(event: KeyboardEvent) {
      // Suppress the item's Space activation before createButton runs. The search itself
      // stays in the bubble phase so item and list handlers can prevent it.
      if (
        !store.disabled &&
        event.key === ' ' &&
        isTypeaheadKey(event) &&
        isEventFromCurrentTarget(event)
      ) {
        event.preventDefault();
      }
    },
    onfocus(event: FocusEvent) {
      if (event.target === event.currentTarget) {
        store.focusList();
        if (event.target !== matchedItem) {
          typeahead.endSession();
        }
      }
    },
    onfocusin(event: FocusEvent) {
      // Focus that moves to another item ends the search, even when it comes back to the match.
      if (
        event.target !== event.currentTarget &&
        event.target !== matchedItem &&
        isEventFromCurrentTarget(event)
      ) {
        typeahead.endSession();
      }
    },
    onblur(event: FocusEvent) {
      if (event.target === event.currentTarget) {
        handleLeaveList(event);
      }
    },
    onfocusout(event: FocusEvent) {
      if (event.target !== event.currentTarget) {
        handleLeaveList(event);
      }
    },
    onclick(event: MouseEvent) {
      // A click in the list ends the search, so the next key starts a new one and Space presses
      // the focused item.
      if (isEventFromCurrentTarget(event)) {
        typeahead.endSession();
      }
    },
    onpointerdown(event: PointerEvent) {
      if (isEventFromCurrentTarget(event)) {
        store.context.pointerPressed = true;
      }
    },
    onpointerup(event: PointerEvent) {
      if (isEventFromCurrentTarget(event)) {
        store.context.pointerPressed = false;
      }
    },
    onpointercancel(event: PointerEvent) {
      if (isEventFromCurrentTarget(event)) {
        store.context.pointerPressed = false;
      }
    },
  });

  const renderProps = $derived([
    defaultProps,
    restProps,
    (otherProps: Record<PropertyKey, any>) => ({
      ...otherProps,
      onkeydown(event: BaseUIEvent<KeyboardEvent>) {
        makeEventPreventable(event);
        otherProps.onkeydown?.(event);
        handleKeyDown(event);
      },
    }),
  ]);
</script>

<CompositeList {elementsRef} onMapChange={syncActiveItem}>
  <Render
    defaultTagName="div"
    {render}
    state={componentState}
    class={classProp}
    style={styleProp}
    bind:ref
    attachment={listAttachment}
    props={renderProps}
  >
    {@render children?.()}
  </Render>
</CompositeList>
