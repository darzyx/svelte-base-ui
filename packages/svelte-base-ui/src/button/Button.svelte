<script lang="ts">
  import { Render } from '../use-render/index.js';
  import { createButton } from '../internals/use-button/index.js';
  import type { ButtonProps, ButtonState } from './types.js';

  let {
    disabled = false,
    focusableWhenDisabled = false,
    nativeButton = true,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ButtonProps = $props();

  const { getButtonProps, buttonAttachment } = createButton({
    disabled: () => disabled,
    focusableWhenDisabled: () => focusableWhenDisabled,
    native: () => nativeButton,
  });

  const componentState = $derived<ButtonState>({ disabled });
  const renderProps = $derived([restProps, getButtonProps]);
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
