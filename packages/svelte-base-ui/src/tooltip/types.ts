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
import type { PortalContainer } from '../floating/types.js';
import type { BaseUIComponentProps } from '../types/index.js';
import type { TooltipHandle } from './store/TooltipHandle.js';

export type TooltipRootChangeEventReason =
  | typeof REASONS.triggerHover
  | typeof REASONS.triggerFocus
  | typeof REASONS.triggerPress
  | typeof REASONS.outsidePress
  | typeof REASONS.escapeKey
  | typeof REASONS.disabled
  | typeof REASONS.imperativeAction
  | typeof REASONS.none;

export type TooltipRootChangeEventDetails = BaseUIChangeEventDetails<TooltipRootChangeEventReason> & {
  preventUnmountOnClose: () => void;
};

export type TooltipInstantType =
  | 'delay'
  | 'dismiss'
  | 'focus'
  | 'trigger-change'
  | 'tracking-cursor'
  | undefined;

export interface TooltipProviderProps {
  delay?: number | undefined;
  closeDelay?: number | undefined;
  timeout?: number | undefined;
  children?: Snippet | undefined;
}

export interface TooltipRootProps<Payload = unknown> {
  open?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean, eventDetails: TooltipRootChangeEventDetails) => void) | undefined;
  onOpenChangeComplete?: ((open: boolean) => void) | undefined;
  disabled?: boolean | undefined;
  disableHoverablePopup?: boolean | undefined;
  trackCursorAxis?: 'none' | 'x' | 'y' | 'both' | undefined;
  handle?: TooltipHandle<Payload> | undefined;
  triggerId?: string | null | undefined;
  defaultTriggerId?: string | null | undefined;
  children?: Snippet<[{ payload: Payload | undefined }]> | Snippet | undefined;
}

export interface TooltipTriggerState {
  open: boolean;
}

export interface TooltipTriggerProps<Payload = unknown> extends BaseUIComponentProps<
  'button',
  TooltipTriggerState
> {
  delay?: number | undefined;
  closeDelay?: number | undefined;
  closeOnClick?: boolean | undefined;
  disabled?: boolean | undefined;
  handle?: TooltipHandle<Payload> | undefined;
  payload?: Payload | undefined;
  id?: string | undefined;
  children?: Snippet | undefined;
}

export interface TooltipPortalProps extends BaseUIComponentProps<'div', Record<string, never>> {
  container?: PortalContainer | undefined;
  keepMounted?: boolean | undefined;
  children?: Snippet | undefined;
}

export interface TooltipPositionerState {
  open: boolean;
  side: Side;
  align: Align;
  anchorHidden: boolean;
  instant: TooltipInstantType;
}

export interface TooltipPositionerProps extends BaseUIComponentProps<
  'div',
  TooltipPositionerState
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

export interface TooltipPopupState {
  open: boolean;
  side: Side;
  align: Align;
  transitionStatus: TransitionStatus;
  instant: TooltipInstantType;
}

export interface TooltipPopupProps extends BaseUIComponentProps<'div', TooltipPopupState> {
  children?: Snippet | undefined;
}

export interface TooltipArrowState {
  open: boolean;
  side: Side;
  align: Align;
  uncentered: boolean;
}

export interface TooltipArrowProps extends BaseUIComponentProps<'div', TooltipArrowState> {
  children?: Snippet | undefined;
}

export interface TooltipViewportState {
  activationDirection: string | undefined;
  transitioning: boolean;
  instant: TooltipInstantType;
}

export interface TooltipViewportProps extends BaseUIComponentProps<'div', TooltipViewportState> {
  children?: Snippet | undefined;
}
