<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { numberFieldStateAttributesMapping } from '../NumberFieldContext.svelte.js';
  import { createNumberFieldStepperButton } from '../createNumberFieldStepperButton.svelte.js';
  import type { NumberFieldButtonProps } from '../types.js';

  let {
    nativeButton = true,
    disabled: disabledProp = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLButtonElement | null | undefined>(),
    children,
    ...restProps
  }: NumberFieldButtonProps = $props();

  const stepper = createNumberFieldStepperButton({
    isIncrement: false,
    disabled: () => disabledProp,
    nativeButton: () => nativeButton,
  });

  const renderProps = $derived([stepper.baseProps, restProps, stepper.getButtonProps]);
</script>

<Render
  defaultTagName="button"
  {render}
  state={stepper.state}
  stateAttributesMapping={numberFieldStateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={stepper.attachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
