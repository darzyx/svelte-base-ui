import type { Snippet } from 'svelte';
import type { BaseUIComponentProps } from '../types/index.js';

export type ProgressStatus = 'indeterminate' | 'progressing' | 'complete';

export interface ProgressRootState {
  status: ProgressStatus;
}

export interface ProgressRootProps extends BaseUIComponentProps<
  'div',
  ProgressRootState,
  HTMLDivElement
> {
  'aria-valuetext'?: string | undefined;
  format?: Intl.NumberFormatOptions | undefined;
  getAriaValueText?: ((formattedValue: string, value: number | null) => string) | undefined;
  locale?: Intl.LocalesArgument | undefined;
  max?: number | undefined;
  min?: number | undefined;
  value: number | null;
}

export interface ProgressTrackState extends ProgressRootState {}
export interface ProgressTrackProps extends BaseUIComponentProps<
  'div',
  ProgressTrackState,
  HTMLDivElement
> {}

export interface ProgressIndicatorState extends ProgressRootState {}
export interface ProgressIndicatorProps extends BaseUIComponentProps<
  'div',
  ProgressIndicatorState,
  HTMLDivElement
> {}

export interface ProgressLabelState extends ProgressRootState {}
export interface ProgressLabelProps extends BaseUIComponentProps<
  'span',
  ProgressLabelState,
  HTMLSpanElement
> {}

export interface ProgressValueState extends ProgressRootState {}
export interface ProgressValueProps extends Omit<
  BaseUIComponentProps<'span', ProgressValueState, HTMLSpanElement>,
  'children'
> {
  children?: Snippet<[formattedValue: string | null, value: number | null]> | undefined;
}
