import type { Snippet } from 'svelte';
import type { Alignment, Side, Strategy } from '@floating-ui/dom';
import type { BaseUIComponentProps } from '../types/index.js';
import type { PortalContainer } from '../internals/portal/index.js';
import type { TransitionStatus } from '../internals/stateAttributesMapping.js';
import type {
  PopoverPositionerState,
  PopoverRootChangeEventDetails,
  PopoverRootChangeEventReason,
} from './root/PopoverRootContext.svelte.js';

export type {
  PopoverPositionerState,
  PopoverRootChangeEventDetails,
  PopoverRootChangeEventReason,
};

export interface PopoverRootState {}

export interface PopoverRootProps {
  open?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  onOpenChange?:
    | ((open: boolean, eventDetails: PopoverRootChangeEventDetails) => void)
    | undefined;
  onOpenChangeComplete?: ((open: boolean) => void) | undefined;
  modal?: boolean | 'trap-focus' | undefined;
  children?: Snippet | undefined;
}

export interface PopoverTriggerState {
  open: boolean;
  disabled: boolean;
}

export interface PopoverTriggerProps
  extends BaseUIComponentProps<'button', PopoverTriggerState, HTMLElement> {
  disabled?: boolean | undefined;
  nativeButton?: boolean | undefined;
}

export interface PopoverPortalProps {
  container?: PortalContainer;
  keepMounted?: boolean | undefined;
  ref?: HTMLDivElement | null | undefined;
  children?: Snippet | undefined;
}

export interface PopoverPositionerProps
  extends BaseUIComponentProps<'div', PopoverPositionerState, HTMLDivElement> {
  side?: Side | undefined;
  align?: Alignment | 'center' | undefined;
  sideOffset?: number | undefined;
  alignOffset?: number | undefined;
  collisionPadding?: number | undefined;
  positionMethod?: Strategy | undefined;
  arrowPadding?: number | undefined;
  anchor?: HTMLElement | null | undefined;
}

export interface PopoverPopupState {
  open: boolean;
  side: Side;
  align: Alignment | 'center';
  transitionStatus: TransitionStatus;
}

export interface PopoverPopupProps
  extends BaseUIComponentProps<'div', PopoverPopupState, HTMLDivElement> {}

export interface PopoverArrowState {
  open: boolean;
  side: Side;
  align: Alignment | 'center';
  uncentered: boolean;
}

export interface PopoverArrowProps
  extends BaseUIComponentProps<'div', PopoverArrowState, HTMLDivElement> {}

export interface PopoverCloseState {}

export interface PopoverCloseProps
  extends BaseUIComponentProps<'button', PopoverCloseState, HTMLElement> {
  disabled?: boolean | undefined;
  nativeButton?: boolean | undefined;
}

export interface PopoverTitleState {}

export interface PopoverTitleProps
  extends BaseUIComponentProps<'h2', PopoverTitleState, HTMLHeadingElement> {}

export interface PopoverDescriptionState {}

export interface PopoverDescriptionProps
  extends BaseUIComponentProps<'p', PopoverDescriptionState, HTMLParagraphElement> {}
