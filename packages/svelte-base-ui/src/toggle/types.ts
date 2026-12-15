import type { BaseUIChangeEventDetails, BaseUIComponentProps } from '../types/index.js';
import type { REASONS } from '../internals/reasons.js';

export type ToggleChangeEventReason = typeof REASONS.none;
export type ToggleChangeEventDetails = BaseUIChangeEventDetails<ToggleChangeEventReason>;

export interface ToggleState {
  pressed: boolean;
  disabled: boolean;
}

export interface ToggleProps<Value extends string = string> extends Omit<
  BaseUIComponentProps<'button', ToggleState, HTMLElement>,
  'value'
> {
  pressed?: boolean | undefined;
  defaultPressed?: boolean | undefined;
  disabled?: boolean | undefined;
  onPressedChange?:
    ((pressed: boolean, eventDetails: ToggleChangeEventDetails) => void) | undefined;
  value?: Value | undefined;
  nativeButton?: boolean | undefined;
}
