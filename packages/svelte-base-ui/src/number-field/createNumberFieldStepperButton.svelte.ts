import { untrack } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import { createButton } from '../internals/use-button/index.js';
import {
  createPressAndHold,
  isTouchLikePointerType,
} from '../internals/createPressAndHold.svelte.js';
import {
  createChangeEventDetails,
  createGenericEventDetails,
} from '../internals/createBaseUIEventDetails.js';
import { REASONS } from '../internals/reasons.js';
import {
  useNumberFieldContext,
  type EventWithOptionalKeyState,
} from './NumberFieldContext.svelte.js';
import { parseNumber } from './utils/parse.js';
import type { NumberFieldChangeEventReason } from './types.js';

export interface CreateNumberFieldStepperButtonOptions {
  isIncrement: boolean;
  disabled: () => boolean;
  nativeButton: () => boolean;
}

export function createNumberFieldStepperButton(options: CreateNumberFieldStepperButtonOptions) {
  const { isIncrement } = options;
  const nf = useNumberFieldContext();

  const isAtBoundary = $derived(
    nf.value != null &&
      (isIncrement ? nf.value >= nf.maxWithDefault : nf.value <= nf.minWithDefault),
  );
  const disabled = $derived(options.disabled() || nf.disabled || isAtBoundary);
  const effectiveDisabled = $derived(disabled || nf.readOnly);

  const pressReason: NumberFieldChangeEventReason = isIncrement
    ? REASONS.incrementPress
    : REASONS.decrementPress;

  let buttonEl = $state.raw<HTMLElement | null>(null);

  function commitValue(nativeEvent: Event): void {
    const shouldCommitInputValue = !nf.allowInputSync;
    nf.allowInputSync = true;

    if (!shouldCommitInputValue) {
      nf.lastChangedValue = nf.valueRef.current;
      return;
    }

    const parsedValue = parseNumber(nf.inputValue, nf.locale, nf.format);
    if (parsedValue !== null) {
      const details = createChangeEventDetails(pressReason, nativeEvent);
      nf.setValue(parsedValue, details);

      if (!details.isCanceled) {
        nf.valueRef.current = parsedValue;
      }
    }
  }

  const pressAndHold = createPressAndHold({
    disabled: () => effectiveDisabled,
    getElement: () => nf.inputElement ?? buttonEl,
    tick(triggerEvent) {
      const amount = nf.getStepAmount(triggerEvent as EventWithOptionalKeyState | undefined);
      return nf.incrementValue(amount, {
        direction: isIncrement ? 1 : -1,
        event: triggerEvent,
        reason: pressReason,
      });
    },
    onStop(nativeEvent) {
      const committed = nf.lastChangedValue ?? nf.valueRef.current;
      nf.onValueCommitted(committed, createGenericEventDetails(pressReason, nativeEvent));
    },
  });

  function onpointerdown(event: PointerEvent): void {
    if (event.defaultPrevented || nf.readOnly || event.button !== 0 || disabled) {
      return;
    }

    commitValue(event);
    nf.lastChangedValue = null;

    if (!isTouchLikePointerType(event.pointerType)) {
      nf.focusInput();
    }

    pressAndHold.pointerHandlers.onpointerdown(event);
  }

  function onclick(event: MouseEvent): void {
    if (event.defaultPrevented || effectiveDisabled || pressAndHold.shouldSkipClick(event)) {
      return;
    }

    commitValue(event);

    const amount = nf.getStepAmount(event);
    const prev = nf.valueRef.current;

    nf.incrementValue(amount, {
      direction: isIncrement ? 1 : -1,
      event,
      reason: pressReason,
    });

    const committed = nf.lastChangedValue ?? nf.valueRef.current;
    if (committed !== prev) {
      nf.onValueCommitted(committed, createGenericEventDetails(pressReason, event));
    }
  }

  const { getButtonProps, buttonAttachment } = createButton({
    disabled: () => effectiveDisabled,
    native: options.nativeButton,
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

  const baseProps = $derived({
    disabled,
    'aria-label': isIncrement ? 'Increase' : 'Decrease',
    'aria-controls': nf.id,
    tabindex: -1,
    ...pressAndHold.pointerHandlers,
    onpointerdown,
    onclick,
    style: {
      userSelect: 'none',
      WebkitUserSelect: 'none',
    },
  });

  return {
    get state() {
      return componentState;
    },
    get baseProps() {
      return baseProps;
    },
    getButtonProps,
    attachment: combinedAttachment,
  };
}
