<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { isStationaryWebKitPointer, useFloatingTree } from '../../floating/index.js';
  import { useContextMenuRootContext } from '../../context-menu/ContextMenuContext.svelte.js';
  import { useMenuRootContext } from '../MenuContext.svelte.js';
  import { useMenuFilterRuntime } from '../filter/MenuFilterState.svelte.js';
  import { createFilterItem } from '../filter/createFilterItem.svelte.js';
  import { handleMenuItemMouseUp } from '../utils/handleMenuItemMouseUp.js';
  import type { MenuItemState, MenuLinkItemProps } from '../types.js';

  let {
    id: idProp,
    label: labelProp,
    closeOnClick = true,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: MenuLinkItemProps = $props();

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

  const disabled = $derived(store.disabled);
  const highlighted = $derived(store.isHighlighted(itemElement));
  const ariaSelected = $derived(store.getWebkitAriaSelected(highlighted));

  function onclick(event: MouseEvent): void {
    if (disabled) {
      event.preventDefault();
      return;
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
    if (event.key === ' ' && itemElement) {
      event.preventDefault();
      if (!store.isTyping) {
        itemElement.click();
      }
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
    if (!disabled && itemElement && store.highlightedElement !== itemElement) {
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
    });
    return () => {
      unregisterFilter();
      unregister();
      untrack(() => {
        if (itemElement === node) {
          itemElement = null;
        }
      });
    };
  };

  const componentState = $derived<MenuItemState>({
    disabled,
    highlighted,
  });

  const renderProps = $derived([
    {
      id,
      role: 'menuitem',
      tabindex: !store.virtualFocus && store.open && highlighted ? 0 : -1,
      'aria-selected': ariaSelected,
      onclick,
      onmousedown,
      onmouseup,
      onkeydown,
      onmousemove,
      onmouseleave,
      onfocus,
    },
    restProps,
  ]);
</script>

{#if filterItem.visible}
  <Render
    defaultTagName="a"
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
{/if}
