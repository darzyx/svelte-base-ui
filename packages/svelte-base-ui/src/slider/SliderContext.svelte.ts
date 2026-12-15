import { getContext, setContext } from 'svelte';
import type { StateAttributesMapping } from '../internals/getStateAttributesProps.js';
import type { Orientation } from '../types/index.js';
import type {
  SliderRootChangeEventDetails,
  SliderRootChangeEventReason,
  SliderRootCommitEventDetails,
  SliderRootState,
  ThumbAlignment,
  ThumbCollisionBehavior,
} from './types.js';

export const sliderStateAttributesMapping: StateAttributesMapping<SliderRootState> = {
  activeThumbIndex: () => null,
  max: () => null,
  min: () => null,
  minStepsBetweenValues: () => null,
  step: () => null,
  values: () => null,
  disabled(value) {
    return value ? { 'data-disabled': '' } : null;
  },
  dragging(value) {
    return value ? { 'data-dragging': '' } : null;
  },
  orientation(value) {
    return { 'data-orientation': value };
  },
  valid(value) {
    if (value === true) return { 'data-valid': '' };
    if (value === false) return { 'data-invalid': '' };
    return null;
  },
  touched(value) {
    return value ? { 'data-touched': '' } : null;
  },
  dirty(value) {
    return value ? { 'data-dirty': '' } : null;
  },
  filled(value) {
    return value ? { 'data-filled': '' } : null;
  },
  focused(value) {
    return value ? { 'data-focused': '' } : null;
  },
};

export interface SliderContextValue {
  readonly id: string;
  readonly rootLabelId: string;
  readonly labelId: string | undefined;
  readonly disabled: boolean;
  readonly dragging: boolean;
  readonly activeThumbIndex: number;
  readonly lastUsedThumbIndex: number;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly largeStep: number;
  readonly minStepsBetweenValues: number;
  readonly orientation: Orientation;
  readonly isArrayValue: boolean;
  readonly values: readonly number[];
  readonly name: string | undefined;
  readonly form: string | undefined;
  readonly format: Intl.NumberFormatOptions | undefined;
  readonly locale: Intl.LocalesArgument | undefined;
  readonly thumbAlignment: ThumbAlignment;
  readonly inset: boolean;
  readonly renderBeforeHydration: boolean;
  readonly indicatorPosition: readonly [number | undefined, number | undefined];
  readonly thumbCollisionBehavior: ThumbCollisionBehavior;
  readonly state: SliderRootState;
  readonly controlElement: HTMLElement | null;
  readonly thumbElements: readonly HTMLElement[];
  readonly thumbInputIds: readonly string[];
  readonly lastChangeReasonRef: { current: SliderRootChangeEventReason };
  readonly pressedThumbIndexRef: { current: number };
  readonly pressedThumbCenterOffsetRef: { current: number | null };
  readonly pressedValuesRef: { current: readonly number[] | null };
  readonly lastChangeReason: SliderRootChangeEventReason;
  readonly pressedThumbIndex: number;
  readonly pressedThumbCenterOffset: number | null;
  readonly pressedValues: readonly number[] | null;
  setLabelId(id: string | undefined): void;
  setControlElement(el: HTMLElement | null): void;
  setIndicatorPosition(
    updater: (
      prev: readonly [number | undefined, number | undefined],
    ) => [number | undefined, number | undefined],
  ): void;
  setActive(index: number): void;
  setDragging(dragging: boolean): void;
  setPressedState(
    index: number,
    centerOffset: number | null,
    values: readonly number[] | null,
  ): void;
  assignThumbRenderIndex(): number;
  registerThumb(
    element: HTMLElement,
    explicitIndex?: number,
    initialInputId?: string,
  ): {
    getIndex: () => number;
    updateInputId: (inputId: string | undefined) => void;
    unregister: () => void;
  };
  focusThumb(index: number): void;
  setValue(newValue: number | number[], details: SliderRootChangeEventDetails): boolean;
  commitValue(value: number | readonly number[], details: SliderRootCommitEventDetails): void;
  handleInputChange(valueInput: number, index: number, event: Event, isKeyboard?: boolean): void;
  markTouched(): void;
  getThumbInput(index: number): HTMLInputElement | null;
  registerThumbInput(index: number, input: HTMLInputElement | null): void;
}

const SLIDER_ROOT_KEY = Symbol('BaseUISliderRootContext');

export function setSliderRootContext(value: SliderContextValue): void {
  setContext(SLIDER_ROOT_KEY, value);
}

export function useSliderRootContext(): SliderContextValue {
  const ctx = getContext<SliderContextValue | undefined>(SLIDER_ROOT_KEY);
  if (!ctx) {
    throw new Error(
      'Base UI: SliderRootContext is missing. Slider parts must be placed within <Slider.Root>.',
    );
  }
  return ctx;
}
