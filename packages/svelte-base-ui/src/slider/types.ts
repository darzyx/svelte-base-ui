import type { Snippet } from 'svelte';
import type {
  BaseUIChangeEventDetails,
  BaseUIGenericEventDetails,
} from '../internals/createBaseUIEventDetails.js';
import type { REASONS } from '../internals/reasons.js';
import type { FieldRootState } from '../field/types.js';
import type { BaseUIComponentProps, Orientation } from '../types/index.js';

export type ThumbAlignment = 'center' | 'edge' | 'edge-client-only';
export type ThumbCollisionBehavior = 'push' | 'swap' | 'none';

export type SliderRootChangeEventReason =
  | typeof REASONS.inputChange
  | typeof REASONS.trackPress
  | typeof REASONS.drag
  | typeof REASONS.keyboard
  | typeof REASONS.none;

export interface SliderRootChangeEventCustomProperties {
  activeThumbIndex: number;
}

export type SliderRootChangeEventDetails = BaseUIChangeEventDetails<
  SliderRootChangeEventReason,
  SliderRootChangeEventCustomProperties
>;

export type SliderRootCommitEventReason = SliderRootChangeEventReason;
export type SliderRootCommitEventDetails = BaseUIGenericEventDetails<SliderRootCommitEventReason>;

export interface SliderRootState extends FieldRootState {
  activeThumbIndex: number;
  disabled: boolean;
  dragging: boolean;
  max: number;
  min: number;
  minStepsBetweenValues: number;
  orientation: Orientation;
  step: number;
  values: readonly number[];
}

export interface SliderRootProps<
  Value extends number | readonly number[] = number | readonly number[],
> extends BaseUIComponentProps<'div', SliderRootState> {
  value?: Value | undefined;
  defaultValue?: Value | undefined;
  disabled?: boolean | undefined;
  format?: Intl.NumberFormatOptions | undefined;
  locale?: Intl.LocalesArgument | undefined;
  max?: number | undefined;
  min?: number | undefined;
  minStepsBetweenValues?: number | undefined;
  name?: string | undefined;
  form?: string | undefined;
  orientation?: Orientation | undefined;
  step?: number | undefined;
  largeStep?: number | undefined;
  thumbAlignment?: ThumbAlignment | undefined;
  thumbCollisionBehavior?: ThumbCollisionBehavior | undefined;
  onValueChange?:
    | ((
        value: Value extends number ? number : Value,
        eventDetails: SliderRootChangeEventDetails,
      ) => void)
    | undefined;
  onValueCommitted?:
    | ((
        value: Value extends number ? number : Value,
        eventDetails: SliderRootCommitEventDetails,
      ) => void)
    | undefined;
  children?: Snippet | undefined;
}

export interface SliderLabelProps extends BaseUIComponentProps<'div', SliderRootState> {
  children?: Snippet | undefined;
}

export interface SliderValueProps extends Omit<
  BaseUIComponentProps<'output', SliderRootState>,
  'children'
> {
  children?: Snippet<[formattedValues: string[], values: readonly number[]]> | Snippet | undefined;
}

export interface SliderControlProps extends BaseUIComponentProps<'div', SliderRootState> {
  children?: Snippet | undefined;
}

export interface SliderTrackProps extends BaseUIComponentProps<'div', SliderRootState> {
  children?: Snippet | undefined;
}

export interface SliderIndicatorProps extends BaseUIComponentProps<'div', SliderRootState> {
  children?: Snippet | undefined;
}

export interface SliderThumbState extends SliderRootState {
  index: number;
}

export interface SliderThumbProps extends BaseUIComponentProps<'div', SliderThumbState> {
  index?: number | undefined;
  disabled?: boolean | undefined;
  getAriaLabel?: ((index: number) => string) | undefined;
  getAriaValueText?: ((formattedValue: string, value: number, index: number) => string) | undefined;
  inputRef?: HTMLInputElement | null | undefined;
  tabIndex?: number | undefined;
  children?: Snippet | undefined;
}
