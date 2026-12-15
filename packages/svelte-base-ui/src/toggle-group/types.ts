import type {
  BaseUIChangeEventDetails,
  BaseUIComponentProps,
  Orientation,
} from '../types/index.js';
import type { REASONS } from '../internals/reasons.js';

export type ToggleGroupChangeEventReason = typeof REASONS.none;
export type ToggleGroupChangeEventDetails = BaseUIChangeEventDetails<ToggleGroupChangeEventReason>;

export interface ToggleGroupState {
  disabled: boolean;
  multiple: boolean;
  orientation: Orientation;
}

export interface ToggleGroupProps<Value extends string = string> extends BaseUIComponentProps<
  'div',
  ToggleGroupState,
  HTMLDivElement
> {
  value?: readonly Value[] | undefined;
  defaultValue?: readonly Value[] | undefined;
  onValueChange?:
    ((groupValue: Value[], eventDetails: ToggleGroupChangeEventDetails) => void) | undefined;
  disabled?: boolean | undefined;
  orientation?: Orientation | undefined;
  loopFocus?: boolean | undefined;
  multiple?: boolean | undefined;
}
