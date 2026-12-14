<script lang="ts" generics="Value = any">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/createButton.svelte.js';
  import { isVirtualClick } from '../../floating/utils/event.js';
  import { isStationaryWebKitPointer } from '../../floating/index.js';
  import { setSelectItemContext, useSelectRootContext } from '../SelectContext.svelte.js';
  import type { SelectItemProps, SelectItemState } from '../types.js';

  let {
    value = null as Value,
    label: labelProp,
    disabled: disabledProp = false,
    nativeButton = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: SelectItemProps<Value> = $props();

  const store = useSelectRootContext();

  let itemElement = $state.raw<HTMLElement | null>(null);
  let textElement = $state.raw<HTMLElement | null>(null);
  let itemTextLabel = $state<string>('');

  const selected = $derived(store.isSelected(value));
  const disabled = $derived(disabledProp || store.disabled);
  const highlighted = $derived(store.isHighlighted(itemElement));

  let pointerType: 'mouse' | 'touch' | 'pen' | string = 'mouse';
  let allowMouseSelection = false;

  const button = createButton({
    disabled: () => disabled,
    focusableWhenDisabled: () => true,
    native: () => nativeButton,
    composite: () => true,
  });

  // Notify store when an item's `value` prop changes in place (re-anchors & reconciles selections)
  let mountedItem = false;
  $effect.pre(() => {
    void value;
    if (mountedItem) {
      store.notifyItemChanged();
    }
    mountedItem = true;
  });

  setSelectItemContext({
    get selected() {
      return selected;
    },
    get highlighted() {
      return highlighted;
    },
    get disabled() {
      return disabled;
    },
    setTextLabel(text: string) {
      untrack(() => {
        itemTextLabel = text;
      });
    },
    setTextElement(el: HTMLElement | null) {
      untrack(() => {
        textElement = el;
      });
    },
  });

  function resetDragMovement(): void {
    store.selectionState.dragY = 0;
  }

  function onclick(event: MouseEvent): void {
    const isMouseClick = pointerType !== 'touch';
    const clickPointerType = (event as PointerEvent).pointerType;
    const isVirtualMouseClick =
      isMouseClick &&
      isVirtualClick(event) &&
      (clickPointerType !== undefined || highlighted);
    const isInvalidMouseClick =
      isMouseClick && !isVirtualMouseClick && !allowMouseSelection;

    allowMouseSelection = false;

    if (disabled || isInvalidMouseClick) {
      return;
    }

    store.selectItem(value, event);
  }

  function onkeydown(event: KeyboardEvent): void {
    if (itemElement) {
      store.setHighlightedElement(itemElement, false);
    }
    if (event.key === ' ' && store.isTyping) {
      // `createButton` skips Space activation for `role="option"` items when keydown is
      // `defaultPrevented`, keeping typeahead spaces from committing a selection.
      event.preventDefault();
    }
  }

  function onpointerenter(event: PointerEvent): void {
    pointerType = event.pointerType;
  }

  function onpointermove(event: PointerEvent): void {
    if (!isStationaryWebKitPointer(event) && event.pointerType !== 'touch') {
      store.pointerModality = true;
    }
    if (event.pointerType === 'mouse' && event.buttons === 1) {
      const selection = store.selectionState;
      selection.dragY += event.movementY;

      if (selection.dragY ** 2 >= 64) {
        selection.allowUnselectedMouseUp = true;
      }
    }
  }

  function onpointerdown(event: PointerEvent): void {
    pointerType = event.pointerType;
    allowMouseSelection = true;
    resetDragMovement();
  }

  function onmouseup(): void {
    resetDragMovement();

    if (disabled || pointerType === 'touch') {
      return;
    }

    // Regular clicks are committed by the click event.
    if (allowMouseSelection) {
      return;
    }

    const disallowSelectedMouseUp =
      !store.selectionState.allowSelectedMouseUp && selected;
    const disallowUnselectedMouseUp =
      !store.selectionState.allowUnselectedMouseUp && !selected;

    if (disallowSelectedMouseUp || disallowUnselectedMouseUp) {
      return;
    }

    allowMouseSelection = true;
    itemElement?.click();
    allowMouseSelection = false;
  }

  function onmousemove(event: MouseEvent): void {
    if (isStationaryWebKitPointer(event)) {
      return;
    }
    if (!store.open || disabled || !store.highlightItemOnHover || !itemElement) {
      return;
    }
    store.pointerModality = true;
    if (store.highlightedElement !== itemElement) {
      store.setHighlightedElement(itemElement, true, false);
    }
  }

  function onfocus(): void {
    if (store.open && itemElement) {
      store.setHighlightedElement(itemElement, false);
    }
  }

  const itemAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      itemElement = node;
    });
    const cleanupButton = button.buttonAttachment(node);
    const getLabel = (): string | null => {
      if (labelProp !== undefined) return labelProp;
      const text = (itemTextLabel || node.textContent?.trim() || '');
      return text === '' ? null : text;
    };
    const unregister = store.registerItem({
      element: node,
      getValue: () => value,
      getLabel,
      getTextElement: () => textElement,
      isDisabled: () => disabled,
    });
    return () => {
      cleanupButton?.();
      unregister();
      untrack(() => {
        if (itemElement === node) {
          itemElement = null;
        }
      });
    };
  };

  const componentState = $derived<SelectItemState>({
    selected,
    highlighted,
    disabled,
  });

  const renderProps = $derived([
    {
      role: 'option',
      tabindex: store.open && highlighted ? 0 : -1,
      'aria-selected': selected ? 'true' : 'false',
      'aria-disabled': disabled ? 'true' : undefined,
      onclick,
      onkeydown,
      onpointerenter,
      onpointermove,
      onpointerdown,
      onmouseup,
      onmousemove,
      onfocus,
    },
    restProps,
    (props: Record<string, any>) => {
      const btnProps = button.getButtonProps(props);
      // Preserve option role & roving tabindex (do not let createButton override role="button" or tabindex=0)
      btnProps.role = 'option';
      btnProps.tabindex = store.open && highlighted ? 0 : -1;
      return btnProps;
    },
  ]);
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
