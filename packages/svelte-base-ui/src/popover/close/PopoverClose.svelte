<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/index.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { usePopoverRootContext } from '../root/PopoverRootContext.svelte.js';
  import type { PopoverCloseProps } from '../types.js';

  let {
    nativeButton = true,
    disabled = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: PopoverCloseProps = $props();

  const store = usePopoverRootContext();

  $effect.pre(() => {
    return store.registerClosePart();
  });

  const { getButtonProps, buttonAttachment } = createButton({
    disabled: () => disabled,
    native: () => nativeButton,
  });

  const renderProps = $derived([
    {
      onclick(event: MouseEvent) {
        if (disabled) return;
        store.setOpen(false, createChangeEventDetails(REASONS.closePress, event));
      },
    },
    restProps,
    getButtonProps,
  ]);
</script>

<Render
  defaultTagName="button"
  {render}
  state={{}}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={buttonAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
