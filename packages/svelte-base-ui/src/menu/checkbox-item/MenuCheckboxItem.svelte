<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/createButton.svelte.js';
  import { createControllableState } from '../../internals/createControllableState.svelte.js';
  import { createTransitionStatus } from '../../internals/createTransitionStatus.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { useFloatingTree } from '../../floating/index.js';
  import {
    setMenuCheckboxItemContext,
    useMenuFilterContext,
    useMenuRootContext,
  } from '../MenuContext.svelte.js';
  import type { MenuCheckboxItemProps, MenuCheckboxItemState } from '../types.js';

  let {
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
  const store = useMenuRootContext();
  const floatingTree = useFloatingTree();
  const filterCtx = useMenuFilterContext(true);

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
  const resolvedLabel = $derived(labelProp ?? itemElement?.textContent?.trim() ?? '');
  const visible = $derived(filterCtx ? filterCtx.matchesLabel(resolvedLabel) : true);

  const transition = createTransitionStatus(() => checkedState.current);

  $effect(() => {
    if (!filterCtx) return undefined;
    return filterCtx.registerMatch(generatedId, visible);
  });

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

  function onmouseup(): void {
    if (disabled || !store.allowMouseUpTrigger) return;
    store.allowMouseUpTrigger = false;
    itemElement?.click();
  }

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

  const componentState = $derived<MenuCheckboxItemState>({
    checked: checkedState.current,
    disabled,
    highlighted,
  });

  const renderProps = $derived([
    {
      role: 'menuitemcheckbox',
      'aria-checked': checkedState.current ? 'true' : 'false',
      'aria-disabled': disabled ? 'true' : undefined,
      tabindex: highlighted ? 0 : -1,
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
