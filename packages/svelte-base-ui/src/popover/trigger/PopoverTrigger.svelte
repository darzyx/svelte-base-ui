<script lang="ts">
  import type { Attachment } from 'svelte/attachments';
  import type { BaseUIComponentProps, BaseUIEvent } from '../../types/index.js';
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/index.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { usePopoverRootContext } from '../root/PopoverRootContext.svelte.js';

  export interface PopoverTriggerState {
    open: boolean;
    disabled: boolean;
  }

  export interface PopoverTriggerProps
    extends BaseUIComponentProps<'button', PopoverTriggerState, HTMLElement> {
    disabled?: boolean | undefined;
    nativeButton?: boolean | undefined;
  }

  const triggerStateMapping: StateAttributesMapping<PopoverTriggerState> = {
    open(value) {
      return value ? { 'data-popup-open': '' } : null;
    },
  };

  let {
    disabled = false,
    nativeButton = true,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: PopoverTriggerProps = $props();

  const root = usePopoverRootContext();

  const { getButtonProps, buttonAttachment } = createButton({
    disabled: () => disabled,
    native: () => nativeButton,
  });

  // Single stable attachment created once per instance
  const triggerAttachment: Attachment<HTMLElement> = (node) => {
    root.setTriggerElement(node);
    const cleanupButton = buttonAttachment(node);
    return () => {
      cleanupButton?.();
      if (root.triggerElement === node) {
        root.setTriggerElement(null);
      }
    };
  };

  const componentState = $derived<PopoverTriggerState>({
    open: root.open,
    disabled,
  });

  function handleClick(event: BaseUIEvent<MouseEvent>): void {
    if (disabled) return;
    const details = createChangeEventDetails(
      REASONS.triggerPress,
      event,
      event.currentTarget as Element,
    );
    root.setOpen(!root.open, details);
  }

  const internalProps = $derived([
    {
      'aria-haspopup': 'dialog',
      'aria-expanded': root.open,
      'aria-controls': root.open ? root.popupId : undefined,
      onclick: handleClick,
    },
    (props: Record<PropertyKey, any>) => getButtonProps(props),
  ]);
</script>

<Render
  defaultTagName="button"
  {render}
  state={componentState}
  stateAttributesMapping={triggerStateMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={triggerAttachment}
  {internalProps}
  externalProps={restProps}
>
  {@render children?.()}
</Render>
