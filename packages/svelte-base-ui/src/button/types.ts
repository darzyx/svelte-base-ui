import type { BaseUIComponentProps } from '../types/index.js';

export interface ButtonState {
  disabled: boolean;
}

export interface ButtonProps extends BaseUIComponentProps<'button', ButtonState, HTMLElement> {
  disabled?: boolean | undefined;
  focusableWhenDisabled?: boolean | undefined;
  nativeButton?: boolean | undefined;
}
