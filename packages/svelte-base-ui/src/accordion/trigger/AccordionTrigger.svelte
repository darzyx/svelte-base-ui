<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/index.js';
  import { useCollapsibleRootContext } from '../../collapsible/root/CollapsibleRootContext.svelte.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { triggerOpenStateMapping } from '../../utils/collapsibleOpenStateMapping.js';
  import { useAccordionItemContext } from '../item/AccordionItemContext.svelte.js';
  import { accordionStateAttributesMapping } from '../item/stateAttributesMapping.js';
  import type { AccordionItemState, AccordionTriggerProps } from '../types.js';

  const stateAttributesMapping: StateAttributesMapping<AccordionItemState> = {
    ...accordionStateAttributesMapping,
    ...triggerOpenStateMapping,
  };

  let {
    disabled: disabledProp = false,
    id: idProp,
    nativeButton = true,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: AccordionTriggerProps = $props();

  const collapsible = useCollapsibleRootContext();
  const item = useAccordionItemContext();

  const disabled = $derived(disabledProp || collapsible.disabled);
  const registeredId = $derived(idProp || undefined);
  const id = $derived(registeredId ?? item.defaultTriggerId);

  $effect.pre(() => {
    const reg = registeredId;
    item.setTriggerId((currentId) => reg ?? (currentId === null ? undefined : currentId));
    return () => {
      item.setTriggerId((currentId) => (currentId === reg ? null : currentId));
    };
  });

  const { getButtonProps, buttonAttachment } = createButton({
    disabled: () => disabled,
    native: () => nativeButton,
  });

  const renderProps = $derived([
    {
      'aria-controls': collapsible.open ? collapsible.panelId : undefined,
      'aria-expanded': collapsible.open,
      id,
      onclick: collapsible.handleTrigger,
    },
    restProps,
    getButtonProps,
  ]);
</script>

<Render
  defaultTagName="button"
  {render}
  state={item.state}
  {stateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={buttonAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
