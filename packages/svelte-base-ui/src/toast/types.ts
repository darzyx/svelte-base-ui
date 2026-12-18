import type { Snippet } from 'svelte';
import type { Padding } from '@floating-ui/dom';
import type { TransitionStatus } from '../internals/createTransitionStatus.svelte.js';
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
import type { ToastManager } from './createToastManager.js';

export type ToastSwipeDirection = 'up' | 'down' | 'left' | 'right';

export interface ToastActionPropsOption {
  children?: any;
  onclick?: (event: MouseEvent) => void;
  [key: string]: any;
}

export interface ToastPositionerOptions {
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
}

export interface ToastObject<Data extends object = any> {
  id: string;
  ref?: { current: HTMLElement | null } | undefined;
  title?: any;
  description?: any;
  type?: string | undefined;
  timeout?: number | undefined;
  priority?: 'low' | 'high' | undefined;
  transitionStatus?: TransitionStatus | undefined;
  limited?: boolean | undefined;
  height?: number | undefined;
  updateKey?: number | undefined;
  actionProps?: ToastActionPropsOption | undefined;
  positionerProps?: ToastPositionerOptions | undefined;
  data?: Data | undefined;
  onClose?: (() => void) | undefined;
  onRemove?: (() => void) | undefined;
}

export type ToastManagerAddOptions<Data extends object = any> = Omit<
  ToastObject<Data>,
  'id' | 'transitionStatus' | 'limited' | 'height' | 'ref' | 'updateKey'
> & {
  id?: string | undefined;
};

export type ToastManagerUpdateOptions<Data extends object = any> = Partial<
  Omit<ToastManagerAddOptions<Data>, 'id'>
>;

export interface ToastManagerPromiseOptions<Value, Data extends object = any> {
  loading: string | ToastManagerAddOptions<Data>;
  success:
    | string
    | ToastManagerUpdateOptions<Data>
    | ((result: Value) => string | ToastManagerUpdateOptions<Data>);
  error:
    | string
    | ToastManagerUpdateOptions<Data>
    | ((error: any) => string | ToastManagerUpdateOptions<Data>);
}

export interface ToastProviderProps {
  timeout?: number | undefined;
  limit?: number | undefined;
  toastManager?: ToastManager | undefined;
  children?: Snippet | undefined;
}

export interface ToastViewportState {
  expanded: boolean;
}

export interface ToastViewportProps extends BaseUIComponentProps<'div', ToastViewportState> {
  children?: Snippet | undefined;
}

export interface ToastRootState {
  transitionStatus: TransitionStatus;
  expanded: boolean;
  limited: boolean;
  type: string | undefined;
  swiping: boolean;
  swipeDirection: ToastSwipeDirection | undefined;
}

export interface ToastRootProps<Data extends object = any> extends BaseUIComponentProps<
  'div',
  ToastRootState
> {
  toast: ToastObject<Data>;
  swipeDirection?: ToastSwipeDirection | Array<ToastSwipeDirection> | undefined;
  children?: Snippet | undefined;
}

export interface ToastContentState {
  expanded: boolean;
  behind: boolean;
}

export interface ToastContentProps extends BaseUIComponentProps<'div', ToastContentState> {
  children?: Snippet | undefined;
}

export interface ToastTitleState {
  type: string | undefined;
}

export interface ToastTitleProps extends BaseUIComponentProps<'h2', ToastTitleState> {
  children?: Snippet | undefined;
}

export interface ToastDescriptionState {
  type: string | undefined;
}

export interface ToastDescriptionProps extends BaseUIComponentProps<'p', ToastDescriptionState> {
  children?: Snippet | undefined;
}

export interface ToastCloseState {
  type: string | undefined;
}

export interface ToastCloseProps extends BaseUIComponentProps<'button', ToastCloseState> {
  nativeButton?: boolean | undefined;
  disabled?: boolean | undefined;
  children?: Snippet | undefined;
}

export interface ToastActionState {
  type: string | undefined;
}

export interface ToastActionProps extends BaseUIComponentProps<'button', ToastActionState> {
  nativeButton?: boolean | undefined;
  disabled?: boolean | undefined;
  children?: Snippet | undefined;
}

export interface ToastPortalState {}

export interface ToastPortalProps extends BaseUIComponentProps<'div', ToastPortalState> {
  container?: PortalContainer | undefined;
  children?: Snippet | undefined;
}

export interface ToastPositionerState {
  side: Side;
  align: Align;
  anchorHidden: boolean;
}

export interface ToastPositionerProps extends BaseUIComponentProps<'div', ToastPositionerState> {
  toast: ToastObject<any>;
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

export interface ToastArrowState {
  side: Side;
  align: Align;
  uncentered: boolean;
}

export interface ToastArrowProps extends BaseUIComponentProps<'div', ToastArrowState> {
  children?: Snippet | undefined;
}
