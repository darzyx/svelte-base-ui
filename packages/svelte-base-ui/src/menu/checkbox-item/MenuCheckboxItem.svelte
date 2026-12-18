<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { createButton } from '../../internals/use-button/createButton.svelte.js';
  import { createControllableState } from '../../internals/createControllableState.svelte.js';
  import { createTransitionStatus } from '../../internals/createTransitionStatus.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { isStationaryWebKitPointer, useFloatingTree } from '../../floating/index.js';
  import { useContextMenuRootContext } from '../../context-menu/ContextMenuContext.svelte.js';
  import { setMenuCheckboxItemContext, useMenuRootContext } from '../MenuContext.svelte.js';
  import { useMenuFilterRuntime } from '../filter/MenuFilterState.svelte.js';
  import { createFilterItem } from '../filter/createFilterItem.svelte.js';
  import { handleMenuItemMouseUp } from '../utils/handleMenuItemMouseUp.js';
  import type { MenuCheckboxItemProps, MenuCheckboxItemState } from '../types.js';

  let {
    id: idProp,
    label: labelProp,
    checked = $bindable<boolean | undefined>(),
    defaultChecked = false,
    onCheckedChange,
    disabled: disabledProp = false,
    closeOnClick = false,
    nativeButton = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: MenuCheckboxItemProps = $props();

  const generatedId = $props.id();
  const id = $derived(idProp ?? generatedId);
  const store = useMenuRootContext();
  const contextMenuCtx = useContextMenuRootContext(true);
  const floatingTree = useFloatingTree();

  const runtime = useMenuFilterRuntime(true);
  const itemFilterRuntime =
    runtime && store.virtualFocus && runtime.store === store ? runtime : null;
  const filterItem = createFilterItem({
    runtime: itemFilterRuntime,
    getLabel: () => labelProp,
  });

  let itemElement = $state.raw<HTMLElement | null>(null);

  const checkedState = createControllableState<boolean>({
    prop: () => checked,
    onPropWrite: (next) => {
      checked = next;
    },
    defaultValue: () => defaultChecked,
    name: 'MenuCheckboxItem',
    state: 'checked',
  });

  const disabled = $derived(disabledProp || store.disabled);
  const highlighted = $derived(store.isHighlighted(itemElement));
  const ariaSelected = $derived(store.getWebkitAriaSelected(highlighted));

  const transition = createTransitionStatus(() => checkedState.current);

  setMenuCheckboxItemContext({
    get checked() {
      return checkedState.current;
    },
    get disabled() {
      return disabled;
    },
    get highlighted() {
      return highlighted;
    },
    get transitionStatus() {
      return transition.transitionStatus;
    },
  });

  const button = createButton({
    disabled: () => disabled,
    focusableWhenDisabled: () => true,
    composite: () => true,
    native: () => nativeButton,
  });

  function onclick(event: MouseEvent): void {
    if (disabled) return;
    const nextChecked = !checkedState.current;
    const details = createChangeEventDetails(REASONS.itemPress, event);
    onCheckedChange?.(nextChecked, details);
    if (!details.isCanceled) {
      checkedState.set(nextChecked);
    }
    if (closeOnClick) {
      if (floatingTree) {
        floatingTree.events.emit('close', event);
      } else {
        store.setOpen(false, createChangeEventDetails(REASONS.itemPress, event));
      }
    }
  }

  function onmousedown(event: MouseEvent): void {
    if (store.virtualFocus) {
      event.preventDefault();
      return;
    }
    if (!disabled && event.button === 0 && !event.defaultPrevented && itemElement) {
      itemElement.focus({ preventScroll: true });
    }
  }

  function onmouseup(event: MouseEvent): void {
    handleMenuItemMouseUp(event, itemElement, store, contextMenuCtx);
  }

  function onkeydown(event: KeyboardEvent): void {
    if (event.key === ' ' && store.isTyping) {
      event.preventDefault();
    }
  }

  function onkeyup(event: KeyboardEvent): void {
    if (event.key === ' ' && store.isTyping) {
      event.preventDefault();
    }
  }

  function onmousemove(event: MouseEvent): void {
    if (isStationaryWebKitPointer(event)) {
      return;
    }
    if (!disabled && store.highlightItemOnHover && itemElement) {
      store.pointerModality = true;
      if (store.highlightedElement !== itemElement) {
        store.setHighlightedElement(
          itemElement,
          !store.virtualFocus,
          false,
          REASONS.pointer,
          event,
        );
      }
    }
  }

  function onmouseleave(event: MouseEvent): void {
    if (!store.resetOnPointerLeave || !store.pointerModality) return;
    if (itemElement && store.highlightedElement === itemElement) {
      store.setHighlightedElement(null, false, false, REASONS.pointer, event);
    }
  }

  function onfocus(): void {
    if (
      itemElement &&
      !itemElement.hasAttribute('disabled') &&
      store.highlightedElement !== itemElement
    ) {
      store.setHighlightedElement(itemElement, false);
    }
  }

  const itemAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      itemElement = node;
    });
    const unregisterFilter = filterItem.trackElement(node);
    const unregister = store.registerItem({
      element: node,
      getLabel: () => labelProp ?? node.textContent?.trim() ?? '',
      isDisabled: () => disabled,
      isNativelyDisabled: () => node.hasAttribute('disabled'),
    });
    const cleanupButton = button.buttonAttachment(node);
    return () => {
      unregisterFilter();
      unregister();
      cleanupButton?.();
      untrack(() => {
        if (itemElement === node) {
          itemElement = null;
        }
      });
    };
  };

  const checkboxItemMapping: StateAttributesMapping<MenuCheckboxItemState> = {
    checked(value) {
      return value ? { 'data-checked': '' } : { 'data-unchecked': '' };
    },
  };

  const componentState = $derived<MenuCheckboxItemState>({
    checked: checkedState.current,
    disabled,
    highlighted,
  });

  const renderProps = $derived([
    {
      id,
      role: 'menuitemcheckbox',
      'aria-checked': checkedState.current ? 'true' : 'false',
      'aria-disabled': disabled ? 'true' : undefined,
      'aria-selected': ariaSelected,
      tabindex: !store.virtualFocus && store.open && highlighted ? 0 : -1,
      onclick,
      onmousedown,
      onmouseup,
      onkeydown,
      onkeyup,
      onmousemove,
      onmouseleave,
      onfocus,
    },
    restProps,
    button.getButtonProps,
  ]);
</script>

{#if filterItem.visible}
  <Render
    defaultTagName="div"
    {render}
    state={componentState}
    stateAttributesMapping={checkboxItemMapping}
    class={classProp}
    style={styleProp}
    bind:ref
    attachment={itemAttachment}
    props={renderProps}
  >
    {@render children?.()}
  </Render>
{/if}
