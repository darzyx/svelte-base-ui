import type { Snippet } from 'svelte';
import type { Padding } from '@floating-ui/dom';
import type { BaseUIChangeEventDetails } from '../internals/createBaseUIEventDetails.js';
import type { TransitionStatus } from '../internals/createTransitionStatus.svelte.js';
import type { REASONS } from '../internals/reasons.js';
import type {
  Align,
  AnchorProp,
  Boundary,
  CollisionAvoidance,
  OffsetFunction,
  Side,
} from '../internals/createAnchorPositioning.svelte.js';
import type {
  InitialFocusProp,
  PortalContainer,
  ReturnFocusProp,
} from '../floating/types.js';
import type { BaseUIComponentProps } from '../types/index.js';
import type { PopoverHandle } from './store/PopoverHandle.js';

export type PopoverRootChangeEventReason =
  | typeof REASONS.triggerHover
  | typeof REASONS.triggerFocus
  | typeof REASONS.triggerPress
  | typeof REASONS.outsidePress
  | typeof REASONS.escapeKey
  | typeof REASONS.closePress
  | typeof REASONS.focusOut
  | typeof REASONS.imperativeAction
  | typeof REASONS.none;

export type PopoverRootChangeEventDetails =
  BaseUIChangeEventDetails<PopoverRootChangeEventReason> & {
    /** Prevents the popup from unmounting until the `unmount` action is called. */
    preventUnmountOnClose: () => void;
  };

export type PopoverInstantType = 'dismiss' | 'click' | 'focus' | 'trigger-change' | undefined;

export interface PopoverRootActions {
  unmount: () => void;
  close: () => void;
}

export interface PopoverRootProps<Payload = unknown> {
  open?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean, eventDetails: PopoverRootChangeEventDetails) => void) | undefined;
  onOpenChangeComplete?: ((open: boolean) => void) | undefined;
  modal?: boolean | 'trap-focus' | undefined;
  handle?: PopoverHandle<Payload> | undefined;
  triggerId?: string | null | undefined;
  defaultTriggerId?: string | null | undefined;
  children?: Snippet<[{ payload: Payload | undefined }]> | Snippet | undefined;
}

export interface PopoverTriggerState {
  open: boolean;
  disabled: boolean;
}

export interface PopoverTriggerProps<Payload = unknown> extends BaseUIComponentProps<
  'button',
  PopoverTriggerState
> {
  nativeButton?: boolean | undefined;
  disabled?: boolean | undefined;
  openOnHover?: boolean | undefined;
  delay?: number | undefined;
  closeDelay?: number | undefined;
  handle?: PopoverHandle<Payload> | undefined;
  payload?: Payload | undefined;
  id?: string | undefined;
  children?: Snippet | undefined;
}

export interface PopoverPortalProps extends BaseUIComponentProps<'div', Record<string, never>> {
  container?: PortalContainer | undefined;
  keepMounted?: boolean | undefined;
  children?: Snippet | undefined;
}

export interface PopoverBackdropState {
  open: boolean;
  transitionStatus: TransitionStatus;
}

export interface PopoverBackdropProps extends BaseUIComponentProps<'div', PopoverBackdropState> {
  children?: Snippet | undefined;
}

export interface PopoverPositionerState {
  open: boolean;
  side: Side;
  align: Align;
  anchorHidden: boolean;
  nested: boolean;
  instant: PopoverInstantType;
}

export interface PopoverPositionerProps extends BaseUIComponentProps<
  'div',
  PopoverPositionerState
> {
  anchor?: AnchorProp;
  positionMethod?: 'absolute' | 'fixed' | undefined;
  side?: Side | undefined;
  align?: Align | undefined;
  sideOffset?: number | OffsetFunction | undefined;
  alignOffset?: number | OffsetFunction | undefined;
  collisionBoundary?: Boundary | undefined;
  collisionPadding?: Padding | undefined;
  collisionAvoidance?: CollisionAvoidance | undefined;
  sticky?: boolean | undefined;
  arrowPadding?: number | undefined;
  disableAnchorTracking?: boolean | undefined;
  children?: Snippet | undefined;
}

export interface PopoverPopupState {
  open: boolean;
  side: Side;
  align: Align;
  transitionStatus: TransitionStatus;
  instant: PopoverInstantType;
}

export interface PopoverPopupProps extends BaseUIComponentProps<'div', PopoverPopupState> {
  initialFocus?: InitialFocusProp;
  finalFocus?: ReturnFocusProp;
  children?: Snippet | undefined;
}

export interface PopoverArrowState {
  open: boolean;
  side: Side;
  align: Align;
  uncentered: boolean;
}

export interface PopoverArrowProps extends BaseUIComponentProps<'div', PopoverArrowState> {
  children?: Snippet | undefined;
}

export interface PopoverTitleProps extends BaseUIComponentProps<'h2', Record<string, never>> {
  children?: Snippet | undefined;
}

export interface PopoverDescriptionProps extends BaseUIComponentProps<'p', Record<string, never>> {
  children?: Snippet | undefined;
}

export interface PopoverCloseProps extends BaseUIComponentProps<'button', Record<string, never>> {
  nativeButton?: boolean | undefined;
  disabled?: boolean | undefined;
  children?: Snippet | undefined;
}

export interface PopoverViewportState {
  activationDirection: string | undefined;
  transitioning: boolean;
  instant: PopoverInstantType;
}

export interface PopoverViewportProps extends BaseUIComponentProps<'div', PopoverViewportState> {
  children?: Snippet | undefined;
}
