<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createCollapsibleRoot } from '../../collapsible/root/createCollapsibleRoot.svelte.js';
  import { setCollapsibleRootContext } from '../../collapsible/root/CollapsibleRootContext.svelte.js';
  import { useAccordionRootContext } from '../root/AccordionRootContext.svelte.js';
  import { setAccordionItemContext } from './AccordionItemContext.svelte.js';
  import { accordionStateAttributesMapping } from './stateAttributesMapping.js';
  import type {
    AccordionItemChangeEventDetails,
    AccordionItemProps,
    AccordionItemState,
  } from '../types.js';

  let {
    disabled: disabledProp = false,
    onOpenChange: onOpenChangeProp,
    value: valueProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: AccordionItemProps = $props();

  const uid = $props.id();
  const fallbackValue = `${uid}-val`;
  const defaultPanelId = `${uid}-panel`;
  const defaultTriggerId = `${uid}-trigger`;

  const root = useAccordionRootContext();
  const value = $derived(valueProp ?? fallbackValue);
  const disabled = $derived(disabledProp || root.disabled);
  const isOpen = $derived(root.value.includes(value));

  let itemEl = $state.raw<HTMLDivElement | null>(null);
  let registeredTriggerId = $state<string | null | undefined>(undefined);
  const triggerId = $derived(
    registeredTriggerId === null ? undefined : (registeredTriggerId ?? defaultTriggerId),
  );

  function handleOpenChange(nextOpen: boolean, details: AccordionItemChangeEventDetails): void {
    onOpenChangeProp?.(nextOpen, details);
    if (details.isCanceled) {
      return;
    }
    root.handleValueChange(value, nextOpen, details);
  }

  const collapsible = createCollapsibleRoot({
    open: () => isOpen,
    onOpenPropWrite: () => {},
    defaultOpen: () => false,
    disabled: () => disabled,
    defaultPanelId,
    onOpenChange: handleOpenChange,
  });

  setCollapsibleRootContext(collapsible);

  const index = $derived(root.getItemIndex(itemEl));

  const componentState = $derived<AccordionItemState>({
    ...root.state,
    hidden: !isOpen && !collapsible.mounted,
    index,
    disabled,
    open: isOpen,
  });

  setAccordionItemContext({
    defaultTriggerId,
    get triggerId() {
      return triggerId;
    },
    get open() {
      return isOpen;
    },
    get state() {
      return componentState;
    },
    setTriggerId(updater) {
      untrack(() => {
        registeredTriggerId = updater(registeredTriggerId);
      });
    },
  });

  const itemAttachment: Attachment<HTMLDivElement> = (node) => {
    untrack(() => {
      itemEl = node;
    });
    const unregister = root.registerItem(node);
    return () => {
      unregister();
      untrack(() => {
        if (itemEl === node) {
          itemEl = null;
        }
      });
    };
  };
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={accordionStateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={itemAttachment}
  props={[restProps]}
>
  {@render children?.()}
</Render>
