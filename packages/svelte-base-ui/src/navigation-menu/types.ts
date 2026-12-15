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
import type { BaseUIComponentProps, Orientation } from '../types/index.js';

export type NavigationMenuActivationDirection = 'left' | 'right' | 'up' | 'down' | null;

export type NavigationMenuRootChangeEventReason =
  | typeof REASONS.triggerPress
  | typeof REASONS.triggerHover
  | typeof REASONS.outsidePress
  | typeof REASONS.focusOut
  | typeof REASONS.listNavigation
  | typeof REASONS.escapeKey
  | typeof REASONS.linkPress
  | typeof REASONS.imperativeAction
  | typeof REASONS.none;

export type NavigationMenuRootChangeEventDetails =
  BaseUIChangeEventDetails<NavigationMenuRootChangeEventReason> & {
    preventUnmountOnClose: () => void;
  };

export interface NavigationMenuRootState {
  open: boolean;
  nested: boolean;
}

export interface NavigationMenuRootProps<Value = any> extends Omit<
  BaseUIComponentProps<'nav', NavigationMenuRootState>,
  'defaultValue'
> {
  value?: Value | null | undefined;
  defaultValue?: Value | null | undefined;
  onValueChange?:
    | ((value: Value | null, eventDetails: NavigationMenuRootChangeEventDetails) => void)
    | undefined;
  onOpenChangeComplete?: ((open: boolean) => void) | undefined;
  delay?: number | undefined;
  closeDelay?: number | undefined;
  orientation?: Orientation | undefined;
  children?: Snippet | undefined;
}

export interface NavigationMenuListState {
  open: boolean;
}

export interface NavigationMenuListProps extends BaseUIComponentProps<
  'ul',
  NavigationMenuListState
> {
  children?: Snippet | undefined;
}

export interface NavigationMenuItemProps extends Omit<
  BaseUIComponentProps<'li', Record<string, never>>,
  'value'
> {
  value?: any;
  children?: Snippet | undefined;
}

export interface NavigationMenuTriggerState {
  open: boolean;
  disabled: boolean;
}

export interface NavigationMenuTriggerProps extends BaseUIComponentProps<
  'button',
  NavigationMenuTriggerState
> {
  disabled?: boolean | undefined;
  nativeButton?: boolean | undefined;
  children?: Snippet | undefined;
}

export interface NavigationMenuIconState {
  open: boolean;
}

export interface NavigationMenuIconProps extends BaseUIComponentProps<
  'span',
  NavigationMenuIconState
> {
  children?: Snippet | undefined;
}

export interface NavigationMenuLinkState {
  active: boolean;
}

export interface NavigationMenuLinkProps extends BaseUIComponentProps<
  'a',
  NavigationMenuLinkState
> {
  active?: boolean | undefined;
  closeOnClick?: boolean | undefined;
  children?: Snippet | undefined;
}

export interface NavigationMenuContentState {
  open: boolean;
  transitionStatus: TransitionStatus;
  activationDirection: NavigationMenuActivationDirection;
}

export interface NavigationMenuContentProps extends BaseUIComponentProps<
  'div',
  NavigationMenuContentState
> {
  keepMounted?: boolean | undefined;
  children?: Snippet | undefined;
}

export interface NavigationMenuPortalProps extends BaseUIComponentProps<
  'div',
  Record<string, never>
> {
  container?: PortalContainer | undefined;
  keepMounted?: boolean | undefined;
  children?: Snippet | undefined;
}

export interface NavigationMenuBackdropState {
  open: boolean;
  transitionStatus: TransitionStatus;
}

export interface NavigationMenuBackdropProps extends BaseUIComponentProps<
  'div',
  NavigationMenuBackdropState
> {
  children?: Snippet | undefined;
}

export interface NavigationMenuPositionerState {
  open: boolean;
  side: Side;
  align: Align;
  anchorHidden: boolean;
  instant: boolean;
}

export interface NavigationMenuPositionerProps extends BaseUIComponentProps<
  'div',
  NavigationMenuPositionerState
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

export interface NavigationMenuPopupState {
  open: boolean;
  side: Side;
  align: Align;
  anchorHidden: boolean;
  transitionStatus: TransitionStatus;
}

export interface NavigationMenuPopupProps extends BaseUIComponentProps<
  'nav',
  NavigationMenuPopupState
> {
  children?: Snippet | undefined;
}

export interface NavigationMenuViewportState {
  activationDirection: NavigationMenuActivationDirection;
}

export interface NavigationMenuViewportProps extends BaseUIComponentProps<
  'div',
  NavigationMenuViewportState
> {
  children?: Snippet | undefined;
}

export interface NavigationMenuArrowState {
  open: boolean;
  side: Side;
  align: Align;
  uncentered: boolean;
}

export interface NavigationMenuArrowProps extends BaseUIComponentProps<
  'div',
  NavigationMenuArrowState
> {
  children?: Snippet | undefined;
}
