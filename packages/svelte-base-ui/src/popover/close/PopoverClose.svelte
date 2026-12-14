<script lang="ts">
  import type { BaseUIEvent } from '../../types/index.js';
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/index.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { usePopoverRootContext } from '../root/PopoverRootContext.svelte.js';
  import type { PopoverCloseProps, PopoverCloseState } from '../types.js';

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

  const renderProps = $derived([{ onclick: handleClick }, restProps, getButtonProps]);
</script>

<Render
  defaultTagName="button"
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={buttonAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
