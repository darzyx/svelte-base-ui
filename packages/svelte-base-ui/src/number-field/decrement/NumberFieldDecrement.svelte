<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/index.js';
  import {
    createPressAndHold,
    isTouchLikePointerType,
  } from '../../internals/createPressAndHold.svelte.js';
  import { REASONS } from '../../internals/reasons.js';
  import {
    numberFieldStateAttributesMapping,
    useNumberFieldContext,
  } from '../NumberFieldContext.svelte.js';
  import { parseNumber } from '../parse.js';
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

  const nf = useNumberFieldContext();
  const atMin = $derived(nf.min !== undefined && nf.value !== null && nf.value <= nf.min);
  const disabled = $derived(nf.disabled || disabledProp || atMin);
  const effectiveDisabled = $derived(disabled || nf.readOnly);

  let buttonEl = $state.raw<HTMLElement | null>(null);

  function getStepAmount(event?: Event): number {
    const e = event as (MouseEvent | PointerEvent | KeyboardEvent) | undefined;
    if (e?.altKey) return nf.smallStep;
    if (e?.shiftKey) return nf.largeStep;
    return nf.step;
  }

  function commitDirtyInput(event: Event): void {
    const shouldCommitInput = !nf.allowInputSync;
    nf.allowInputSync = true;
    if (!shouldCommitInput) {
      nf.lastChangedValue = nf.value;
      return;
    }
    const parsed = parseNumber(nf.inputValue, nf.locale, nf.format);
    if (parsed !== null) {
      nf.setValue(parsed, { reason: REASONS.decrementPress, event, commit: false });
    }
  }

  const pressAndHold = createPressAndHold({
    disabled: () => effectiveDisabled,
    getElement: () => nf.inputElement ?? buttonEl,
    tick(triggerEvent) {
      return nf.incrementValue(getStepAmount(triggerEvent), {
        direction: -1,
        reason: REASONS.decrementPress,
        event: triggerEvent,
        commit: false,
      });
    },
    onStop(nativeEvent) {
      nf.commitCurrentValue(REASONS.decrementPress, nativeEvent);
    },
  });

  function onpointerdown(event: PointerEvent): void {
    if (event.defaultPrevented || effectiveDisabled || event.button !== 0) return;
    commitDirtyInput(event);
    if (!isTouchLikePointerType(event.pointerType)) {
      nf.focusInput();
    }
    pressAndHold.pointerHandlers.onpointerdown(event);
  }

  function onclick(event: MouseEvent): void {
    if (effectiveDisabled || pressAndHold.shouldSkipClick(event)) {
      return;
    }
    commitDirtyInput(event);
    const prev = nf.value;
    nf.incrementValue(getStepAmount(event), {
      direction: -1,
      reason: REASONS.decrementPress,
      event,
      commit: false,
    });
    if (nf.value !== prev) {
      nf.commitCurrentValue(REASONS.decrementPress, event);
    }
  }

  const { getButtonProps, buttonAttachment } = createButton({
    disabled: () => effectiveDisabled,
    native: () => nativeButton,
    focusableWhenDisabled: () => true,
  });

  const combinedAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      buttonEl = node;
    });
    const clean = buttonAttachment(node);
    return () => {
      clean?.();
      untrack(() => {
        if (buttonEl === node) buttonEl = null;
      });
    };
  };

  const componentState = $derived({ ...nf.state, disabled });

  const renderProps = $derived([
    {
      disabled,
      'aria-label': 'Decrease',
      'aria-controls': nf.id,
      tabindex: -1,
      ...pressAndHold.pointerHandlers,
      onpointerdown,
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
  state={componentState}
  stateAttributesMapping={numberFieldStateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={combinedAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
