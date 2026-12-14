<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/createButton.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { useFloatingTree } from '../../floating/index.js';
  import { platform } from '../../utils/platform/index.js';
  import { dispatchClickWithModifiers } from '../../utils/dispatchClickWithModifiers.js';
  import { useContextMenuRootContext } from '../../context-menu/ContextMenuContext.svelte.js';
  import { useMenuFilterContext, useMenuRootContext } from '../MenuContext.svelte.js';
  import type { MenuItemProps, MenuItemState } from '../types.js';

  let {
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
  const store = useMenuRootContext();
  const contextMenuCtx = useContextMenuRootContext(true);
  const floatingTree = useFloatingTree();
  const filterCtx = useMenuFilterContext(true);

  let itemElement = $state.raw<HTMLElement | null>(null);

  const disabled = $derived(disabledProp || store.disabled);
  const highlighted = $derived(store.isHighlighted(itemElement));

  const resolvedLabel = $derived(labelProp ?? itemElement?.textContent?.trim() ?? '');
  const visible = $derived(filterCtx ? filterCtx.matchesLabel(resolvedLabel) : true);

  $effect(() => {
    if (!filterCtx) return undefined;
    return filterCtx.registerMatch(generatedId, visible);
  });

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

      // On non-macOS platforms, this mouseup belongs to the right-click gesture
      // that opened the context menu, so it must not activate an item.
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

  function onmousemove(): void {
    if (!disabled && store.highlightItemOnHover && itemElement) {
      if (store.highlightedElement !== itemElement) {
        store.setHighlightedElement(itemElement, true);
      }
    }
  }

  function onmouseleave(): void {
    if (itemElement && store.highlightedElement === itemElement) {
      store.setHighlightedElement(null, false);
    }
  }

  function onfocus(): void {
    if (!disabled && itemElement) {
      store.setHighlightedElement(itemElement, false);
    }
  }

  const itemAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      itemElement = node;
    });
    const unregister = store.registerItem({
      element: node,
      getLabel: () => labelProp ?? node.textContent?.trim() ?? '',
      isDisabled: () => disabled || !visible,
    });
    const cleanupButton = button.buttonAttachment(node);
    return () => {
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
      role: 'menuitem',
      tabindex: highlighted ? 0 : -1,
      'aria-disabled': disabled ? 'true' : undefined,
      hidden: !visible ? true : undefined,
      onclick,
      onmouseup,
      onmousemove,
      onmouseleave,
      onfocus,
    },
    restProps,
    button.getButtonProps,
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
