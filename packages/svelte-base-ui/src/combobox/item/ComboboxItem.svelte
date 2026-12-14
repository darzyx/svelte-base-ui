<script lang="ts" generics="Value = any">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { contains, isStationaryWebKitPointer } from '../../floating/index.js';
  import { createTransitionStatus } from '../../internals/createTransitionStatus.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import {
    setComboboxItemContext,
    useComboboxRootContext,
  } from '../ComboboxContext.svelte.js';
  import type { ComboboxItemProps, ComboboxItemState } from '../types.js';

  let {
    id: idProp,
    value,
    index: indexProp,
    disabled: disabledProp = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ComboboxItemProps<Value> = $props();

  const generatedId = $props.id();
  const store = useComboboxRootContext();

  let itemElement = $state.raw<HTMLElement | null>(null);

  const resolvedIndex = $derived.by(() => {
    if (indexProp !== undefined) return indexProp;
    if (store.virtualized) {
      return store.resolveVirtualizedIndex(value);
    }
    return undefined;
  });

  const isRegistered = $derived(
    indexProp === -1 ? false : store.virtualized ? (resolvedIndex ?? -1) >= 0 : true,
  );

  const id = $derived(isRegistered ? (idProp ?? generatedId) : idProp);

  const selected = $derived(store.isSelected(value));
  const disabled = $derived(disabledProp || store.disabled);
  const highlighted = $derived(isRegistered && store.isHighlighted(itemElement));
  const transition = createTransitionStatus(() => selected);

  $effect.pre(() => {
    void value;
    if (itemElement) {
      store.syncSelectedIndex(false);
    }
  });

  setComboboxItemContext({
    get selected() {
      return selected;
    },
    get highlighted() {
      return highlighted;
    },
    get disabled() {
      return disabled;
    },
    get transitionStatus() {
      return transition.transitionStatus;
    },
  });

  let committedOnMouseUp = false;

  function isLinkElement(el: HTMLElement | null): HTMLAnchorElement | null {
    if (!el) return null;
    if (el.tagName === 'A' && el.hasAttribute('href')) {
      return el as HTMLAnchorElement;
    }
    return el.querySelector('a[href]') as HTMLAnchorElement | null;
  }

  function onpointerdown(event: PointerEvent): void {
    if (disabled || !isRegistered) return;
    if (event.isPrimary === false) return;
    if (itemElement) {
      store.pointerDownItemElement = itemElement;
    }
  }

  function onmousedown(event: MouseEvent): void {
    if (event.button === 0) {
      event.preventDefault();
    }
  }

  function onmouseup(event: MouseEvent): void {
    if (disabled || !isRegistered || event.button !== 0 || !itemElement) return;
    // Drag-selection: commit on mouseup if this item is highlighted and pointerdown did NOT
    // start on this item itself (otherwise normal click handles it).
    if (
      store.highlightedElement === itemElement &&
      store.pointerDownItemElement !== itemElement
    ) {
      committedOnMouseUp = true;
      store.dragSelectFromTrigger = false;
      store.selectItem(value, event);
    }
    if (store.pointerDownItemElement === itemElement) {
      store.pointerDownItemElement = null;
    }
  }

  function onclick(event: MouseEvent): void {
    if (disabled || !isRegistered) return;
    if (committedOnMouseUp) {
      committedOnMouseUp = false;
      return;
    }
    const anchor = isLinkElement(event.currentTarget as HTMLElement | null);
    if (anchor) {
      const href = anchor.getAttribute('href') ?? '';
      if (href.startsWith('#')) {
        store.setOpen(false, createChangeEventDetails(REASONS.linkPress, event));
      }
      return;
    }
    store.selectItem(value, event);
  }

  function onmousemove(event: MouseEvent): void {
    if (isStationaryWebKitPointer(event)) {
      return;
    }
    if (!disabled && isRegistered && store.highlightItemOnHover && itemElement) {
      store.pointerModality = true;
      if (store.highlightedElement !== itemElement) {
        store.setHighlightedEntry(
          {
            id: id ?? generatedId,
            element: itemElement,
            getValue: () => value,
            getLabel: () => store.getItemLabel(value) || itemElement?.textContent?.trim() || '',
            isDisabled: () => disabled,
            getIndex: () => resolvedIndex,
          },
          'pointer',
          event,
        );
      }
    }
  }

  function onpointermove(event: PointerEvent): void {
    if (event.pointerType === 'touch' || isStationaryWebKitPointer(event)) return;
    onmousemove(event);
  }

  function onpointerleave(event: PointerEvent): void {
    if (event.pointerType === 'touch' || !store.pointerModality) return;
    if (store.keepHighlight) return;
    const related = event.relatedTarget as Element | null;
    if (!related || !contains(store.popupElement, related)) {
      store.setHighlightedEntry(null, 'pointer', event);
    }
  }

  const itemAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      itemElement = node;
    });

    let unregister: (() => void) | undefined;

    $effect(() => {
      if (!isRegistered) {
        unregister?.();
        unregister = undefined;
        return;
      }
      const currentId = id ?? generatedId;
      const entry = {
        id: currentId,
        element: node,
        getValue: () => value,
        getLabel: () => store.getItemLabel(value) || node.textContent?.trim() || '',
        isDisabled: () => disabled,
        getIndex: () => resolvedIndex,
      };
      unregister = store.registerItem(entry);
      return () => {
        unregister?.();
        unregister = undefined;
      };
    });

    return () => {
      unregister?.();
      unregister = undefined;
      untrack(() => {
        if (itemElement === node) {
          itemElement = null;
        }
      });
    };
  };

  const componentState = $derived<ComboboxItemState>({
    selected,
    highlighted,
    disabled,
  });

  const renderProps = $derived([
    {
      id,
      role: store.grid ? 'gridcell' : 'option',
      'aria-selected': selected ? 'true' : 'false',
      'aria-disabled': disabled ? 'true' : undefined,
      onpointerdown,
      onmousedown,
      onmouseup,
      onclick,
      onmousemove,
      onpointermove,
      onpointerleave,
    },
    restProps,
    (props: Record<string, any>) =>
      disabled ? { ...props, onclick: undefined, onkeydown: undefined } : props,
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
