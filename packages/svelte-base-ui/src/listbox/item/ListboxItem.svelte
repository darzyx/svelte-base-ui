<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import type { BaseUIEvent } from '../../types/index.js';
  import { Render } from '../../use-render/index.js';
  import { makeEventPreventable } from '../../merge-props/index.js';
  import { platform } from '../../utils/platform/index.js';
  import { activeElement, contains } from '../../utils/shadowDom.js';
  import { isEventFromCurrentTarget } from '../../floating/utils/element.js';
  import { createButton } from '../../internals/use-button/index.js';
  import { createCompositeListItem } from '../../internals/composite/index.js';
  import { isMacToggleKey } from '../utils/listKeyCommand.js';
  import type { RenderedItem } from '../utils/renderedItems.js';
  import { useListboxRootContext } from '../root/ListboxRootContext.svelte.js';
  import { setListboxItemContext } from './ListboxItemContext.svelte.js';
  import type { ListboxItemProps, ListboxItemState } from '../types.js';

  let {
    value: itemValue,
    label,
    disabled: disabledProp,
    nativeButton = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ListboxItemProps = $props();

  const store = useListboxRootContext();

  const ownDisabled = $derived(disabledProp ?? false);

  // Registered along with the item's position, so that the list reads the value, label and
  // disabled state of every rendered item at the moment their positions change.
  const metadata: RenderedItem = {
    value: untrack(() => itemValue),
    disabled: untrack(() => ownDisabled),
    label: untrack(() => label),
  };

  const listItem = createCompositeListItem<RenderedItem>({
    guess: true,
    metadata: () => metadata,
  });

  const index = $derived(listItem.index);
  const hasRegistered = $derived(index !== -1);
  const rootDisabled = $derived(store.disabled);
  const active = $derived(store.isActive(index));
  const highlighted = $derived(store.isHighlighted(index));
  const selected = $derived(store.isSelected(itemValue));
  const disabled = $derived(rootDisabled || ownDisabled);

  let itemElement: HTMLElement | null = null;
  // Whether the key being held is a repeat of Space or Enter.
  let repeatedPress = false;

  $effect.pre(() => {
    const currentValue = itemValue;
    const currentDisabled = ownDisabled;
    const currentLabel = label;
    const currentIndex = index;
    const registered = hasRegistered;

    untrack(() => {
      const affectsTabStop =
        !Object.is(metadata.value, currentValue) || metadata.disabled !== currentDisabled;
      if (!affectsTabStop && metadata.label === currentLabel) {
        return;
      }
      metadata.value = currentValue;
      metadata.disabled = currentDisabled;
      metadata.label = currentLabel;
      if (registered) {
        store.itemPropsChanged(currentIndex, metadata, affectsTabStop);
      }
    });
  });

  // The list holds focus for an item that stopped rendering. When this is that item, rendered
  // again, it takes focus back.
  $effect.pre(() => {
    const registered = hasRegistered;
    void index;
    const currentValue = itemValue;
    if (registered && itemElement) {
      untrack(() => {
        store.itemMounted(itemElement, currentValue);
      });
    }
  });

  const { getButtonProps, buttonAttachment } = createButton({
    disabled: () => disabled,
    focusableWhenDisabled: () => true,
    disabledKeys: () => 'activation',
    native: () => nativeButton,
    composite: () => true,
  });

  // Single stable attachment created once per instance.
  const itemAttachment: Attachment<HTMLElement> = (node) => {
    itemElement = node;
    const cleanupButton = buttonAttachment(node);
    const cleanupListItem = listItem.attachment(node);
    untrack(() => {
      if (hasRegistered) {
        store.itemMounted(node, itemValue);
      }
    });
    return () => {
      cleanupListItem?.();
      cleanupButton?.();
      untrack(() => {
        // The item's value when it stops rendering, not when the effect ran.
        store.itemUnmounting(node, metadata.value);
      });
      if (itemElement === node) {
        itemElement = null;
      }
    };
  };

  function handleItemKeyDown(event: BaseUIEvent<KeyboardEvent>): void {
    // The item's button doesn't press it on Option+Space, so it's handled here.
    if (isMacToggleKey(event, { multiple: store.state.multiple, mac: platform.os.mac })) {
      event.preventDefault();
      event.preventBaseUIHandler();
      // Holding the key presses the item once, not on every repeat.
      if (!event.repeat) {
        store.pressItem(index, { shiftKey: event.shiftKey, ctrlKey: true }, event);
      }
    }
  }

  const componentState = $derived<ListboxItemState>({
    disabled,
    selected,
    highlighted,
  });

  const defaultProps = $derived<Record<PropertyKey, any>>({
    role: 'option',
    'aria-selected': selected ? 'true' : 'false',
    tabindex: active && !rootDisabled ? 0 : -1,
    onfocus(event: FocusEvent) {
      // Track DOM focus even while disabled, so the tab stop is correct on re-enable.
      if (isEventFromCurrentTarget(event)) {
        store.focusItem(index, itemValue, event, itemElement);
      }
    },
    onblur(event: FocusEvent) {
      if (!isEventFromCurrentTarget(event)) {
        return;
      }
      // The key's release goes to whatever has focus next, so the repeat ends here.
      repeatedPress = false;
      // In real browsers, detaching a focused item from the DOM during Svelte's teardown fires
      // `blur` while `isConnected` is already `false`, before `itemUnmounting` runs. Let
      // `itemUnmounting` handle focus handoff instead of clearing focus/highlight state here.
      if (itemElement && !itemElement.isConnected) {
        return;
      }
      if (event.relatedTarget === null && itemElement) {
        store.recordDetachBlurCandidate(itemElement);
      }
      if (itemElement && activeElement(itemElement) !== itemElement) {
        store.clearLastFocusedElement(itemElement);
      }
      // Moving focus to another item keeps the highlight; it moves with focus instead. So does
      // the list holding focus for an item that stopped rendering.
      const listElement = store.state.listElement;
      const nextTarget = event.relatedTarget as Element | null;
      if (
        contains(listElement, nextTarget) &&
        (nextTarget !== listElement || store.isHoldingFocus())
      ) {
        return;
      }
      store.unhighlightItem(event);
    },
    onkeydowncapture(event: BaseUIEvent<KeyboardEvent>) {
      if (!isEventFromCurrentTarget(event)) {
        return;
      }
      // Holding Space or Enter presses the item once, not on every repeat of the key.
      repeatedPress =
        event.repeat && (event.key === ' ' || event.code === 'Space' || event.key === 'Enter');
      // A disabled item's button ignores key presses, so they're handled here.
      if (ownDisabled && !rootDisabled) {
        handleItemKeyDown(event);
      }
    },
    onkeydown(event: BaseUIEvent<KeyboardEvent>) {
      if (isEventFromCurrentTarget(event)) {
        handleItemKeyDown(event);
      }
    },
    onkeyup(event: KeyboardEvent) {
      if (isEventFromCurrentTarget(event)) {
        repeatedPress = false;
      }
    },
    // Handled while capturing, since a disabled item's button ignores presses.
    onmousedowncapture(event: MouseEvent) {
      // A press with a modifier selects items, so it doesn't also select the text between them.
      // Preventing that also keeps the press from moving focus, so the item takes it.
      if (
        !rootDisabled &&
        event.button === 0 &&
        store.state.multiple !== false &&
        (event.shiftKey || event.ctrlKey || event.metaKey) &&
        isEventFromCurrentTarget(event)
      ) {
        event.preventDefault();
        itemElement?.focus({
          preventScroll: true,
          focusVisible: false,
        } as Parameters<HTMLElement['focus']>[0]);
      }
    },
    onclick(event: MouseEvent) {
      if (!isEventFromCurrentTarget(event)) {
        return;
      }
      if (repeatedPress) {
        return;
      }

      store.pressItem(
        index,
        {
          shiftKey: event.shiftKey,
          ctrlKey: event.ctrlKey || event.metaKey,
        },
        event,
      );
    },
  });

  const renderProps = $derived([
    defaultProps,
    restProps,
    getButtonProps,
    (otherProps: Record<PropertyKey, any>) => ({
      ...otherProps,
      onkeydown(event: BaseUIEvent<KeyboardEvent>) {
        makeEventPreventable(event);
        otherProps.onkeydown?.(event);
        if (!rootDisabled && event.baseUIHandlerPrevented && isEventFromCurrentTarget(event)) {
          store.context.finishPreventedKeyDown();
        }
      },
    }),
  ]);

  setListboxItemContext({
    get selected() {
      return selected;
    },
  });
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={itemAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
