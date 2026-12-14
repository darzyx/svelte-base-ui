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
  const atMax = $derived(nf.max !== undefined && nf.value !== null && nf.value >= nf.max);
  const disabled = $derived(nf.disabled || disabledProp || atMax);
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
      nf.setValue(parsed, { reason: REASONS.incrementPress, event, commit: false });
    }
  }

  const pressAndHold = createPressAndHold({
    disabled: () => effectiveDisabled,
    getElement: () => nf.inputElement ?? buttonEl,
    tick(triggerEvent) {
      return nf.incrementValue(getStepAmount(triggerEvent), {
        direction: 1,
        reason: REASONS.incrementPress,
        event: triggerEvent,
        commit: false,
      });
    },
    onStop(nativeEvent) {
      nf.commitCurrentValue(REASONS.incrementPress, nativeEvent);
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
      direction: 1,
      reason: REASONS.incrementPress,
      event,
      commit: false,
    });
    if (nf.value !== prev) {
      nf.commitCurrentValue(REASONS.incrementPress, event);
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
      'aria-label': 'Increase',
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
