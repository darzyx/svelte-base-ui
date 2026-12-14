<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { useFloatingTree } from '../../floating/index.js';
  import { useMenuFilterContext, useMenuRootContext } from '../MenuContext.svelte.js';
  import type { MenuItemState, MenuLinkItemProps } from '../types.js';

  let {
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
  const store = useMenuRootContext();
  const floatingTree = useFloatingTree();
  const filterCtx = useMenuFilterContext(true);

  let itemElement = $state.raw<HTMLElement | null>(null);

  const disabled = $derived(store.disabled);
  const highlighted = $derived(store.isHighlighted(itemElement));
  const resolvedLabel = $derived(labelProp ?? itemElement?.textContent?.trim() ?? '');
  const visible = $derived(filterCtx ? filterCtx.matchesLabel(resolvedLabel) : true);

  $effect(() => {
    if (!filterCtx) return undefined;
    return filterCtx.registerMatch(generatedId, visible);
  });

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

  function onmouseup(): void {
    if (disabled || !store.allowMouseUpTrigger) return;
    store.allowMouseUpTrigger = false;
    itemElement?.click();
  }

  function onkeydown(event: KeyboardEvent): void {
    if (event.key === ' ' && itemElement) {
      event.preventDefault();
      itemElement.click();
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
    return () => {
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
      role: 'menuitem',
      tabindex: highlighted ? 0 : -1,
      hidden: !visible ? true : undefined,
      onclick,
      onmouseup,
      onkeydown,
      onmousemove,
      onmouseleave,
      onfocus,
    },
    restProps,
  ]);
</script>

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
