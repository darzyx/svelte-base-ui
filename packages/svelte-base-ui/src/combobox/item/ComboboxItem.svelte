<script lang="ts" generics="Value = any">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createTransitionStatus } from '../../internals/createTransitionStatus.svelte.js';
  import {
    setComboboxItemContext,
    useComboboxRootContext,
  } from '../ComboboxContext.svelte.js';
  import type { ComboboxItemProps, ComboboxItemState } from '../types.js';

  let {
    id: idProp,
    value,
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
  const id = $derived(idProp ?? generatedId);

  let itemElement = $state.raw<HTMLElement | null>(null);

  const selected = $derived(store.isSelected(value));
  const disabled = $derived(disabledProp || store.disabled);
  const highlighted = $derived(store.isHighlighted(itemElement));
  const transition = createTransitionStatus(() => selected);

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

  function onclick(event: MouseEvent): void {
    if (disabled) return;
    store.selectItem(value, event);
  }

  function onmousemove(): void {
    if (!disabled && store.highlightItemOnHover && itemElement) {
      if (store.highlightedElement !== itemElement) {
        store.setHighlightedEntry(
          {
            id,
            element: itemElement,
            getValue: () => value,
            getLabel: () => store.getItemLabel(value) || itemElement?.textContent?.trim() || '',
            isDisabled: () => disabled,
          },
          'pointer',
        );
      }
    }
  }

  const itemAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      itemElement = node;
    });
    const entry = {
      id: untrack(() => id),
      element: node,
      getValue: () => value,
      getLabel: () => store.getItemLabel(value) || node.textContent?.trim() || '',
      isDisabled: () => disabled,
    };
    const unregister = store.registerItem(entry);
    return () => {
      unregister();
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
      role: 'option',
      'aria-selected': selected ? 'true' : 'false',
      'aria-disabled': disabled ? 'true' : undefined,
      onclick,
      onmousemove,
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
