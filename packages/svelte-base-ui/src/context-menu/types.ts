import type { Snippet } from 'svelte';
import type { BaseUIComponentProps } from '../types/index.js';
import type {
  MenuPositionerProps,
  MenuPositionerState,
  MenuRootChangeEventDetails,
  MenuRootChangeEventReason,
  MenuRootProps,
} from '../menu/types.js';

export type ContextMenuRootChangeEventReason = MenuRootChangeEventReason;
export type ContextMenuRootChangeEventDetails = MenuRootChangeEventDetails;

export interface ContextMenuRootProps extends Omit<
  MenuRootProps,
  'handle' | 'triggerId' | 'defaultTriggerId'
> {
  children?: Snippet | undefined;
}

export interface ContextMenuTriggerState {
  open: boolean;
}

export interface ContextMenuTriggerProps extends BaseUIComponentProps<
  'div',
  ContextMenuTriggerState
> {
  children?: Snippet | undefined;
}

export interface ContextMenuPositionerState extends MenuPositionerState {}
export interface ContextMenuPositionerProps extends MenuPositionerProps {}
