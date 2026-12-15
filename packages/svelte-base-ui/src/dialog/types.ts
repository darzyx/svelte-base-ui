import type { Snippet } from 'svelte';
import type { BaseUIChangeEventDetails } from '../internals/createBaseUIEventDetails.js';
import type { TransitionStatus } from '../internals/createTransitionStatus.svelte.js';
import type { REASONS } from '../internals/reasons.js';
import type {
  InitialFocusProp,
  PortalContainer,
  ReturnFocusProp,
} from '../floating/types.js';
import type { BaseUIComponentProps } from '../types/index.js';
import type { DialogHandle } from './store/DialogHandle.js';

export type DialogRootChangeEventReason =
  | typeof REASONS.triggerPress
  | typeof REASONS.outsidePress
  | typeof REASONS.escapeKey
  | typeof REASONS.closePress
  | typeof REASONS.focusOut
  | typeof REASONS.imperativeAction
  | typeof REASONS.none;

export type DialogRootChangeEventDetails = BaseUIChangeEventDetails<DialogRootChangeEventReason> & {
  preventUnmountOnClose: () => void;
};

export interface DialogRootProps<Payload = unknown> {
  open?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean, eventDetails: DialogRootChangeEventDetails) => void) | undefined;
  onOpenChangeComplete?: ((open: boolean) => void) | undefined;
  modal?: boolean | 'trap-focus' | undefined;
  disablePointerDismissal?: boolean | undefined;
  role?: 'dialog' | 'alertdialog' | undefined;
  /** @internal */
  isDrawer?: boolean | undefined;
  handle?: DialogHandle<Payload> | undefined;
  triggerId?: string | null | undefined;
  defaultTriggerId?: string | null | undefined;
  children?: Snippet<[{ payload: Payload | undefined }]> | Snippet | undefined;
}

export interface DialogTriggerState {
  open: boolean;
  disabled: boolean;
}

export interface DialogTriggerProps<Payload = unknown> extends BaseUIComponentProps<
  'button',
  DialogTriggerState
> {
  nativeButton?: boolean | undefined;
  disabled?: boolean | undefined;
  handle?: DialogHandle<Payload> | undefined;
  payload?: NoInfer<Payload> | undefined;
  id?: string | undefined;
  children?: Snippet | undefined;
}

export interface DialogPortalProps extends BaseUIComponentProps<'div', Record<string, never>> {
  container?: PortalContainer | undefined;
  keepMounted?: boolean | undefined;
  children?: Snippet | undefined;
}

export interface DialogBackdropState {
  open: boolean;
  transitionStatus: TransitionStatus;
}

export interface DialogBackdropProps extends BaseUIComponentProps<'div', DialogBackdropState> {
  forceRender?: boolean | undefined;
  children?: Snippet | undefined;
}

export interface DialogViewportState {
  open: boolean;
  nested: boolean;
  nestedDialogOpen: boolean;
  transitionStatus: TransitionStatus;
}

export interface DialogViewportProps extends BaseUIComponentProps<'div', DialogViewportState> {
  children?: Snippet | undefined;
}

export interface DialogPopupState {
  open: boolean;
  nested: boolean;
  nestedDialogOpen: boolean;
  transitionStatus: TransitionStatus;
}

export interface DialogPopupProps extends BaseUIComponentProps<'div', DialogPopupState> {
  initialFocus?: InitialFocusProp;
  finalFocus?: ReturnFocusProp;
  children?: Snippet | undefined;
}

export interface DialogTitleProps extends BaseUIComponentProps<'h2', Record<string, never>> {
  children?: Snippet | undefined;
}

export interface DialogDescriptionProps extends BaseUIComponentProps<'p', Record<string, never>> {
  children?: Snippet | undefined;
}

export interface DialogCloseState {
  disabled: boolean;
}

export interface DialogCloseProps extends BaseUIComponentProps<'button', DialogCloseState> {
  nativeButton?: boolean | undefined;
  disabled?: boolean | undefined;
  children?: Snippet | undefined;
}
