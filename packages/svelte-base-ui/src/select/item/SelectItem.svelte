<script lang="ts" generics="Value = any">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createTransitionStatus } from '../../internals/createTransitionStatus.svelte.js';
  import { setSelectItemContext, useSelectRootContext } from '../SelectContext.svelte.js';
  import type { SelectItemProps, SelectItemState } from '../types.js';

  let {
    value,
    label: labelProp,
    disabled: disabledProp = false,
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
  const transition = createTransitionStatus(() => selected);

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
    get transitionStatus() {
      return transition.transitionStatus;
    },
    setTextLabel(text: string) {
      untrack(() => {
        itemTextLabel = text;
        store.updateItemLabel(value, labelProp ?? text);
      });
    },
    setTextElement(el: HTMLElement | null) {
      untrack(() => {
        textElement = el;
      });
    },
  });

  function onclick(event: MouseEvent): void {
    if (disabled) return;
    store.selectItem(value, event);
  }

  function onkeydown(event: KeyboardEvent): void {
    if (disabled) return;
    if (event.key === 'Enter' || (event.key === ' ' && !store.isTyping)) {
      event.preventDefault();
      store.selectItem(value, event);
    }
  }

  function onmousemove(): void {
    if (!disabled && store.highlightItemOnHover && itemElement) {
      if (store.highlightedElement !== itemElement) {
        store.setHighlightedElement(itemElement, true);
      }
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
    const getLabel = () => labelProp ?? (itemTextLabel || node.textContent?.trim() || '');
    const unregister = store.registerItem({
      element: node,
      getValue: () => value,
      getLabel,
      getTextElement: () => textElement ?? node,
      isDisabled: () => disabled,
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

  const componentState = $derived<SelectItemState>({
    selected,
    highlighted,
    disabled,
  });

  const renderProps = $derived([
    {
      role: 'option',
      tabindex: highlighted ? 0 : -1,
      'aria-selected': selected ? 'true' : 'false',
      'aria-disabled': disabled ? 'true' : undefined,
      onclick,
      onkeydown,
      onmousemove,
      onfocus,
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
