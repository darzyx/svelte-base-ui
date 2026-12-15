import type { BaseUIComponentProps, Orientation } from '../types/index.js';
import type { SeparatorProps, SeparatorState } from '../separator/index.js';

export type ToolbarRootOrientation = Orientation;

export interface ToolbarRootItemMetadata {
  disabled: boolean;
  focusableWhenDisabled: boolean;
}

export interface ToolbarRootState {
  disabled: boolean;
  orientation: ToolbarRootOrientation;
}

export interface ToolbarRootProps extends BaseUIComponentProps<
  'div',
  ToolbarRootState,
  HTMLDivElement
> {
  disabled?: boolean | undefined;
  orientation?: ToolbarRootOrientation | undefined;
  loopFocus?: boolean | undefined;
}

export type ToolbarGroupState = ToolbarRootState;

export interface ToolbarGroupProps extends BaseUIComponentProps<
  'div',
  ToolbarGroupState,
  HTMLDivElement
> {
  disabled?: boolean | undefined;
}

export interface ToolbarButtonState extends ToolbarRootState {
  disabled: boolean;
  focusable: boolean;
}

export interface ToolbarButtonProps extends BaseUIComponentProps<
  'button',
  ToolbarButtonState,
  HTMLElement
> {
  disabled?: boolean | undefined;
  focusableWhenDisabled?: boolean | undefined;
  nativeButton?: boolean | undefined;
}

export interface ToolbarLinkState {
  orientation: ToolbarRootOrientation;
}

export interface ToolbarLinkProps extends BaseUIComponentProps<
  'a',
  ToolbarLinkState,
  HTMLAnchorElement
> {}

export interface ToolbarInputState extends ToolbarRootState {
  disabled: boolean;
  focusable: boolean;
}

export interface ToolbarInputProps extends BaseUIComponentProps<
  'input',
  ToolbarInputState,
  HTMLInputElement
> {
  disabled?: boolean | undefined;
  focusableWhenDisabled?: boolean | undefined;
}

export type ToolbarSeparatorState = SeparatorState;

export interface ToolbarSeparatorProps extends SeparatorProps {
  orientation?: Orientation | undefined;
}
