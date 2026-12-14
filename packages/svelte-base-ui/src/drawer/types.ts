import type { Snippet } from 'svelte';
import type { BaseUIChangeEventDetails } from '../internals/createBaseUIEventDetails.js';
import type { TransitionStatus } from '../internals/createTransitionStatus.svelte.js';
import type { REASONS } from '../internals/reasons.js';
import type {
  DialogBackdropProps,
  DialogCloseProps,
  DialogDescriptionProps,
  DialogPopupProps,
  DialogPortalProps,
  DialogRootChangeEventDetails,
  DialogRootChangeEventReason,
  DialogRootProps,
  DialogTitleProps,
  DialogTriggerProps,
  DialogViewportProps,
  DialogViewportState,
} from '../dialog/types.js';
import type { BaseUIComponentProps } from '../types/index.js';
import type { DrawerHandle } from './handle.js';

export type DrawerSwipeDirection = 'up' | 'down' | 'left' | 'right';
export type DrawerSnapPoint = number | string;

export type DrawerRootChangeEventReason =
  | DialogRootChangeEventReason
  | typeof REASONS.closeWatcher
  | typeof REASONS.swipe;

export type DrawerRootChangeEventDetails =
  BaseUIChangeEventDetails<DrawerRootChangeEventReason> & {
    preventUnmountOnClose: () => void;
  };

export type DrawerSnapPointChangeEventReason = DrawerRootChangeEventReason;
export type DrawerSnapPointChangeEventDetails =
  BaseUIChangeEventDetails<DrawerSnapPointChangeEventReason>;

export interface DrawerProviderProps {
  children?: Snippet | undefined;
}

export interface DrawerVirtualKeyboardProviderProps {
  children?: Snippet | undefined;
}

export interface DrawerRootProps<Payload = unknown> extends Omit<
  DialogRootProps<Payload>,
  'handle' | 'onOpenChange' | 'role' | 'isDrawer'
> {
  handle?: DrawerHandle<Payload> | undefined;
  onOpenChange?: ((open: boolean, eventDetails: DrawerRootChangeEventDetails) => void) | undefined;
  swipeDirection?: DrawerSwipeDirection | undefined;
  snapPoints?: Array<DrawerSnapPoint> | undefined;
  snapPoint?: DrawerSnapPoint | null | undefined;
  defaultSnapPoint?: DrawerSnapPoint | null | undefined;
  onSnapPointChange?:
    | ((
        snapPoint: DrawerSnapPoint | null,
        eventDetails: DrawerSnapPointChangeEventDetails,
      ) => void)
    | undefined;
  snapToSequentialPoints?: boolean | undefined;
}

export type DrawerTriggerProps<Payload = unknown> = Omit<DialogTriggerProps<Payload>, 'handle'> & {
  handle?: DrawerHandle<Payload> | undefined;
};
export type DrawerPortalProps = DialogPortalProps;

export interface DrawerBackdropState {
  open: boolean;
  transitionStatus: TransitionStatus;
}

export interface DrawerBackdropProps extends Omit<
  DialogBackdropProps,
  'class' | 'style' | 'render'
> {
  class?: BaseUIComponentProps<'div', DrawerBackdropState>['class'];
  style?: BaseUIComponentProps<'div', DrawerBackdropState>['style'];
  render?: BaseUIComponentProps<'div', DrawerBackdropState>['render'];
}

export type DrawerViewportState = DialogViewportState;
export type DrawerViewportProps = DialogViewportProps;

export interface DrawerPopupState {
  open: boolean;
  nested: boolean;
  nestedDrawerOpen: boolean;
  nestedDrawerSwiping: boolean;
  swiping: boolean;
  expanded: boolean;
  swipeDirection: DrawerSwipeDirection;
  transitionStatus: TransitionStatus;
}

export interface DrawerPopupProps extends Omit<DialogPopupProps, 'class' | 'style' | 'render'> {
  class?: BaseUIComponentProps<'div', DrawerPopupState>['class'];
  style?: BaseUIComponentProps<'div', DrawerPopupState>['style'];
  render?: BaseUIComponentProps<'div', DrawerPopupState>['render'];
}

export interface DrawerContentProps extends BaseUIComponentProps<'div', Record<string, never>> {
  children?: Snippet | undefined;
}

export type DrawerTitleProps = DialogTitleProps;
export type DrawerDescriptionProps = DialogDescriptionProps;
export type DrawerCloseProps = DialogCloseProps;

export interface DrawerSwipeAreaState {
  open: boolean;
  swiping: boolean;
  swipeDirection: DrawerSwipeDirection;
  disabled: boolean;
}

export interface DrawerSwipeAreaProps extends BaseUIComponentProps<'div', DrawerSwipeAreaState> {
  swipeDirection?: DrawerSwipeDirection | undefined;
  disabled?: boolean | undefined;
  children?: Snippet | undefined;
}

export interface DrawerIndentState {
  active: boolean;
}

export interface DrawerIndentProps extends BaseUIComponentProps<'div', DrawerIndentState> {
  children?: Snippet | undefined;
}

export interface DrawerIndentBackgroundState {
  active: boolean;
}

export interface DrawerIndentBackgroundProps extends BaseUIComponentProps<
  'div',
  DrawerIndentBackgroundState
> {
  children?: Snippet | undefined;
}

export type { DialogRootChangeEventDetails };
