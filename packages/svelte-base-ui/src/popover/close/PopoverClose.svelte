<script lang="ts">
  import type { BaseUIComponentProps, BaseUIEvent } from '../../types/index.js';
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/index.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { usePopoverRootContext } from '../root/PopoverRootContext.svelte.js';

  export interface PopoverCloseState {}

  export interface PopoverCloseProps
    extends BaseUIComponentProps<'button', PopoverCloseState, HTMLElement> {
    disabled?: boolean | undefined;
    nativeButton?: boolean | undefined;
  }

  let {
    disabled = false,
    nativeButton = true,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: PopoverCloseProps = $props();

  const root = usePopoverRootContext();
  const { getButtonProps, buttonAttachment } = createButton({
    disabled: () => disabled,
    native: () => nativeButton,
  });

  function handleClick(event: BaseUIEvent<MouseEvent>): void {
    if (disabled) return;
    const details = createChangeEventDetails(
      REASONS.closePress,
      event,
      event.currentTarget as Element,
    );
    root.setOpen(false, details);
  }

  const componentState: PopoverCloseState = {};

  const internalProps = $derived([
    { onclick: handleClick },
    (props: Record<PropertyKey, any>) => getButtonProps(props),
  ]);
</script>

<Render
  defaultTagName="button"
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={buttonAttachment}
  {internalProps}
  externalProps={restProps}
>
  {@render children?.()}
</Render>
