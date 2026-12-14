import { getContext, setContext } from 'svelte';

export interface NumberFieldScrubAreaContextValue {
  readonly isScrubbing: boolean;
  readonly isTouchInput: boolean;
  readonly isPointerLockDenied: boolean;
  readonly scrubAreaCursorRef: { current: HTMLSpanElement | null };
}

const SCRUB_AREA_KEY = Symbol('BaseUINumberFieldScrubAreaContext');

export function setNumberFieldScrubAreaContext(value: NumberFieldScrubAreaContextValue): void {
  setContext(SCRUB_AREA_KEY, value);
}

export function useNumberFieldScrubAreaContext(): NumberFieldScrubAreaContextValue {
  const ctx = getContext<NumberFieldScrubAreaContextValue | undefined>(SCRUB_AREA_KEY);
  if (!ctx) {
    throw new Error(
      'Base UI: NumberFieldScrubAreaContext is missing. NumberFieldScrubArea parts must be placed within <NumberField.ScrubArea>.',
    );
  }
  return ctx;
}
