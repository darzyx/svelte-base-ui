import type { Snippet } from 'svelte';
import type {
  BaseUIChangeEventDetails,
  BaseUIGenericEventDetails,
} from '../internals/createBaseUIEventDetails.js';
import type { REASONS } from '../internals/reasons.js';
import type { FieldRootState } from '../field/types.js';
import type { BaseUIComponentProps } from '../types/index.js';

export type NumberFieldChangeEventReason =
  | typeof REASONS.inputChange
  | typeof REASONS.inputClear
  | typeof REASONS.inputBlur
  | typeof REASONS.inputPaste
  | typeof REASONS.keyboard
  | typeof REASONS.incrementPress
  | typeof REASONS.decrementPress
  | typeof REASONS.wheel
  | typeof REASONS.scrub
  | typeof REASONS.none;

export interface NumberFieldChangeEventCustomProperties {
  direction?: 1 | -1 | undefined;
}

export type NumberFieldRootChangeEventDetails = BaseUIChangeEventDetails<
  NumberFieldChangeEventReason,
  NumberFieldChangeEventCustomProperties
>;

export type NumberFieldRootCommitEventDetails = BaseUIGenericEventDetails<
  NumberFieldChangeEventReason
>;

export interface NumberFieldRootState extends FieldRootState {
  value: number | null;
  inputValue: string;
  required: boolean;
  disabled: boolean;
  readOnly: boolean;
  scrubbing: boolean;
}

export interface NumberFieldRootProps extends BaseUIComponentProps<'div', NumberFieldRootState> {
  id?: string | undefined;
  value?: number | null | undefined;
  defaultValue?: number | null | undefined;
  min?: number | undefined;
  max?: number | undefined;
  step?: number | 'any' | undefined;
  smallStep?: number | undefined;
  largeStep?: number | undefined;
  required?: boolean | undefined;
  disabled?: boolean | undefined;
  readOnly?: boolean | undefined;
  form?: string | undefined;
  name?: string | undefined;
  allowWheelScrub?: boolean | undefined;
  snapOnStep?: boolean | undefined;
  allowOutOfRange?: boolean | undefined;
  format?: Intl.NumberFormatOptions | undefined;
  locale?: Intl.LocalesArgument | undefined;
  inputRef?: HTMLInputElement | null | undefined;
  onValueChange?:
    | ((value: number | null, eventDetails: NumberFieldRootChangeEventDetails) => void)
    | undefined;
  onValueCommitted?:
    | ((value: number | null, eventDetails: NumberFieldRootCommitEventDetails) => void)
    | undefined;
  children?: Snippet | undefined;
}

export interface NumberFieldGroupProps extends BaseUIComponentProps<'div', NumberFieldRootState> {
  children?: Snippet | undefined;
}

export interface NumberFieldInputProps extends Omit<
  BaseUIComponentProps<'input', NumberFieldRootState>,
  'value' | 'defaultValue'
> {}

export interface NumberFieldButtonProps extends BaseUIComponentProps<
  'button',
  NumberFieldRootState
> {
  nativeButton?: boolean | undefined;
  disabled?: boolean | undefined;
  children?: Snippet | undefined;
}

export interface NumberFieldScrubAreaProps extends BaseUIComponentProps<
  'span',
  NumberFieldRootState
> {
  direction?: 'horizontal' | 'vertical' | undefined;
  pixelSensitivity?: number | undefined;
  teleportDistance?: number | undefined;
  children?: Snippet | undefined;
}

export interface NumberFieldScrubAreaCursorProps extends BaseUIComponentProps<
  'span',
  NumberFieldRootState
> {
  children?: Snippet | undefined;
}
