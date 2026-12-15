import type { BaseUIChangeEventDetails, BaseUIComponentProps } from '../types/index.js';
import type { REASONS } from '../internals/reasons.js';
import type { SwitchRootState } from './root/SwitchRootContext.svelte.js';

export type { SwitchRootState };

export type SwitchRootChangeEventReason = typeof REASONS.none;
export type SwitchRootChangeEventDetails = BaseUIChangeEventDetails<SwitchRootChangeEventReason>;

export interface SwitchRootProps extends Omit<
  BaseUIComponentProps<'span', SwitchRootState, HTMLElement>,
  'onchange'
> {
  id?: string | undefined;
  checked?: boolean | undefined;
  defaultChecked?: boolean | undefined;
  disabled?: boolean | undefined;
  inputRef?: HTMLInputElement | null | undefined;
  name?: string | undefined;
  form?: string | undefined;
  nativeButton?: boolean | undefined;
  onCheckedChange?:
    ((checked: boolean, eventDetails: SwitchRootChangeEventDetails) => void) | undefined;
  readOnly?: boolean | undefined;
  required?: boolean | undefined;
  value?: string | undefined;
  uncheckedValue?: string | undefined;
}

export type SwitchThumbState = SwitchRootState;

export interface SwitchThumbProps extends BaseUIComponentProps<
  'span',
  SwitchThumbState,
  HTMLSpanElement
> {}
