<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/index.js';
  import { REASONS } from '../../internals/reasons.js';
  import { Timeout } from '../../utils/timeout.svelte.js';
  import { Interval } from '../../utils/interval.svelte.js';
  import {
    numberFieldStateAttributesMapping,
    useNumberFieldContext,
  } from '../NumberFieldContext.svelte.js';
  import type { NumberFieldButtonProps } from '../types.js';

  const INITIAL_DELAY = 400;
  const REPEAT_INTERVAL = 60;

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

  const nf = useNumberFieldContext();
  const atMin = $derived(
    !nf.allowOutOfRange && nf.min !== undefined && nf.value !== null && nf.value <= nf.min,
  );
  const disabled = $derived(nf.disabled || nf.readOnly || disabledProp || atMin);

  const delayTimeout = Timeout.create();
  const repeatInterval = Interval.create();
  let didStepOnPointerDown = false;

  function stopRepeat(): void {
    delayTimeout.clear();
    repeatInterval.clear();
  }

  $effect(() => () => stopRepeat());

  $effect.pre(() => {
    if (disabled) {
      stopRepeat();
    }
  });

  function getStepAmount(event: MouseEvent | PointerEvent | KeyboardEvent): number {
    if (event.shiftKey) return nf.largeStep;
    if (event.altKey) return nf.smallStep;
    return nf.step;
  }

  function stepOnce(event: MouseEvent | PointerEvent | KeyboardEvent, commit = false): void {
    if (disabled) return;
    nf.incrementValue(getStepAmount(event), {
      direction: -1,
      reason: REASONS.decrementPress,
      event,
      commit,
    });
  }

  function onpointerdown(event: PointerEvent): void {
    if (disabled || event.button !== 0) return;
    event.preventDefault();
    didStepOnPointerDown = true;
    nf.inputElement?.focus();
    stepOnce(event, false);

    delayTimeout.start(INITIAL_DELAY, () => {
      repeatInterval.start(REPEAT_INTERVAL, () => {
        stepOnce(event, false);
      });
    });
  }

  function onpointerup(event: PointerEvent): void {
    if (didStepOnPointerDown) {
      stopRepeat();
      nf.commitCurrentValue(REASONS.decrementPress, event);
    }
  }

  function onclick(event: MouseEvent): void {
    if (didStepOnPointerDown) {
      didStepOnPointerDown = false;
      return;
    }
    if (disabled) return;
    stepOnce(event, true);
  }

  const { getButtonProps, buttonAttachment } = createButton({
    disabled: () => disabled,
    native: () => nativeButton,
  });

  const renderProps = $derived([
    {
      'aria-label': 'Decrease',
      tabindex: -1,
      onpointerdown,
      onpointerup,
      onpointerleave: stopRepeat,
      onpointercancel: stopRepeat,
      onclick,
      style: {
        userSelect: 'none',
        WebkitUserSelect: 'none',
      },
    },
    restProps,
    getButtonProps,
  ]);
</script>

<Render
  defaultTagName="button"
  {render}
  state={nf.state}
  stateAttributesMapping={numberFieldStateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={buttonAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
