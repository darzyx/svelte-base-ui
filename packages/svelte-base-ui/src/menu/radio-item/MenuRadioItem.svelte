<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/createButton.svelte.js';
  import { createTransitionStatus } from '../../internals/createTransitionStatus.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { defaultItemEquality } from '../../internals/itemEquality.js';
  import { useFloatingTree } from '../../floating/index.js';
  import {
    setMenuRadioItemContext,
    useMenuFilterContext,
    useMenuRadioGroupContext,
    useMenuRootContext,
  } from '../MenuContext.svelte.js';
  import type { MenuRadioItemProps, MenuRadioItemState } from '../types.js';

  let {
    value,
    label: labelProp,
    disabled: disabledProp = false,
    closeOnClick = false,
    nativeButton = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: MenuRadioItemProps = $props();

  const generatedId = $props.id();
  const store = useMenuRootContext();
  const radioGroup = useMenuRadioGroupContext();
  const floatingTree = useFloatingTree();
  const filterCtx = useMenuFilterContext(true);

  let itemElement = $state.raw<HTMLElement | null>(null);

  const checked = $derived(defaultItemEquality(value, radioGroup.value));
  const disabled = $derived(disabledProp || radioGroup.disabled || store.disabled);
  const highlighted = $derived(store.isHighlighted(itemElement));
  const resolvedLabel = $derived(labelProp ?? itemElement?.textContent?.trim() ?? '');
  const visible = $derived(filterCtx ? filterCtx.matchesLabel(resolvedLabel) : true);

  const transition = createTransitionStatus(() => checked);

  $effect(() => {
    if (!filterCtx) return undefined;
    return filterCtx.registerMatch(generatedId, visible);
  });

  setMenuRadioItemContext({
    get checked() {
      return checked;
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
    radioGroup.selectValue(value, event);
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

  const componentState = $derived<MenuRadioItemState>({
    checked,
    disabled,
    highlighted,
  });

  const renderProps = $derived([
    {
      role: 'menuitemradio',
      'aria-checked': checked ? 'true' : 'false',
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
