<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/createButton.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { isStationaryWebKitPointer, useFloatingTree } from '../../floating/index.js';
  import { platform } from '../../utils/platform/index.js';
  import { dispatchClickWithModifiers } from '../../utils/dispatchClickWithModifiers.js';
  import { useContextMenuRootContext } from '../../context-menu/ContextMenuContext.svelte.js';
  import { useMenuRootContext } from '../MenuContext.svelte.js';
  import { useMenuFilterRuntime } from '../filter/MenuFilterState.svelte.js';
  import { createFilterItem } from '../filter/createFilterItem.svelte.js';
  import type { MenuItemProps, MenuItemState } from '../types.js';

  let {
    id: idProp,
    label: labelProp,
    disabled: disabledProp = false,
    closeOnClick = true,
    nativeButton = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: MenuItemProps = $props();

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

  const disabled = $derived(disabledProp || store.disabled);
  const highlighted = $derived(store.isHighlighted(itemElement));
  const ariaSelected = $derived(store.getWebkitAriaSelected(highlighted));

  const button = createButton({
    disabled: () => disabled,
    focusableWhenDisabled: () => true,
    composite: () => true,
    native: () => nativeButton,
  });

  function onclick(event: MouseEvent): void {
    if (disabled) return;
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
    }
  }

  function onmouseup(event: MouseEvent): void {
    if (disabled) return;
    const isContextMenu = contextMenuCtx !== null || store.isContextMenu;
    if (contextMenuCtx) {
      const initialCursorPoint = contextMenuCtx.initialCursorPoint;
      contextMenuCtx.setInitialCursorPoint(null);
      if (
        isContextMenu &&
        initialCursorPoint &&
        Math.abs(event.clientX - initialCursorPoint.x) <= 1 &&
        Math.abs(event.clientY - initialCursorPoint.y) <= 1
      ) {
        return;
      }

      if (isContextMenu && !platform.os.mac && event.button === 2) {
        return;
      }
    }

    if (
      itemElement &&
      store.allowMouseUpTrigger &&
      (!isContextMenu || event.button === 2)
    ) {
      store.allowMouseUpTrigger = false;
      dispatchClickWithModifiers(itemElement, event, {
        detail: 1,
        pointerType: 'mouse',
      });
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

  function onmouseleave(event: MouseEvent): void {
    if (!store.resetOnPointerLeave || !store.pointerModality) return;
    if (itemElement && store.highlightedElement === itemElement) {
      store.setHighlightedElement(null, false, false, REASONS.pointer, event);
    }
  }

  function onpointerout(event: PointerEvent): void {
    if (!store.resetOnPointerLeave || !store.pointerModality) return;
    if (event.pointerType === 'touch') return;
    const related = event.relatedTarget as Node | null;
    if (related && itemElement && itemElement.contains(related)) return;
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

  const componentState = $derived<MenuItemState>({
    disabled,
    highlighted,
  });

  const renderProps = $derived([
    {
      id,
      role: 'menuitem',
      tabindex: !store.virtualFocus && store.open && highlighted ? 0 : -1,
      'aria-disabled': disabled ? 'true' : undefined,
      'aria-selected': ariaSelected,
      onclick,
      onmousedown,
      onkeydown,
      onkeyup,
      onmouseup,
      onmousemove,
      onmouseleave,
      onpointerout,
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
    class={classProp}
    style={styleProp}
    bind:ref
    attachment={itemAttachment}
    props={renderProps}
  >
    {@render children?.()}
  </Render>
{/if}
