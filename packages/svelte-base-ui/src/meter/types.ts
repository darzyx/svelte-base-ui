import type { Snippet } from 'svelte';
import type { BaseUIComponentProps } from '../types/index.js';

export interface MeterRootState {}

export interface MeterRootProps extends BaseUIComponentProps<
  'div',
  MeterRootState,
  HTMLDivElement
> {
  'aria-valuetext'?: string | undefined;
  format?: Intl.NumberFormatOptions | undefined;
  getAriaValueText?: ((formattedValue: string, value: number) => string) | undefined;
  locale?: Intl.LocalesArgument | undefined;
  max?: number | undefined;
  min?: number | undefined;
  value: number;
}

export interface MeterTrackState {}
export interface MeterTrackProps extends BaseUIComponentProps<
  'div',
  MeterTrackState,
  HTMLDivElement
> {}

export interface MeterIndicatorState {}
export interface MeterIndicatorProps extends BaseUIComponentProps<
  'div',
  MeterIndicatorState,
  HTMLDivElement
> {}

export interface MeterLabelState {}
export interface MeterLabelProps extends BaseUIComponentProps<
  'span',
  MeterLabelState,
  HTMLSpanElement
> {}

export interface MeterValueState {}
export interface MeterValueProps extends Omit<
  BaseUIComponentProps<'span', MeterValueState, HTMLSpanElement>,
  'children'
> {
  children?: Snippet<[formattedValue: string, value: number]> | undefined;
}
