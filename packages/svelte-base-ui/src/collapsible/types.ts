import type { BaseUIChangeEventDetails, BaseUIComponentProps } from '../types/index.js';
import type { REASONS } from '../internals/reasons.js';
import type { TransitionStatus } from '../internals/stateAttributesMapping.js';

export type CollapsibleRootChangeEventReason = typeof REASONS.triggerPress | typeof REASONS.none;
export type CollapsibleRootChangeEventDetails =
  BaseUIChangeEventDetails<CollapsibleRootChangeEventReason>;

export interface CollapsibleRootState {
  open: boolean;
  disabled: boolean;
  transitionStatus: TransitionStatus;
}

export interface CollapsibleRootProps extends BaseUIComponentProps<
  'div',
  CollapsibleRootState,
  HTMLDivElement
> {
  open?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  onOpenChange?:
    ((open: boolean, eventDetails: CollapsibleRootChangeEventDetails) => void) | undefined;
  disabled?: boolean | undefined;
}

export type CollapsibleTriggerState = CollapsibleRootState;

export interface CollapsibleTriggerProps extends BaseUIComponentProps<
  'button',
  CollapsibleTriggerState,
  HTMLElement
> {
  disabled?: boolean | undefined;
  nativeButton?: boolean | undefined;
}

export interface CollapsiblePanelState extends CollapsibleRootState {
  transitionStatus: TransitionStatus;
}

export interface CollapsiblePanelProps extends BaseUIComponentProps<
  'div',
  CollapsiblePanelState,
  HTMLDivElement
> {
  hiddenUntilFound?: boolean | undefined;
  keepMounted?: boolean | undefined;
}
