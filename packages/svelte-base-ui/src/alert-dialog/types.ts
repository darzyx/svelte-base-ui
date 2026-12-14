import type {
  DialogBackdropProps,
  DialogBackdropState,
  DialogCloseProps,
  DialogDescriptionProps,
  DialogPopupProps,
  DialogPopupState,
  DialogPortalProps,
  DialogRootChangeEventDetails,
  DialogRootChangeEventReason,
  DialogRootProps,
  DialogTitleProps,
  DialogTriggerProps,
  DialogTriggerState,
  DialogViewportProps,
  DialogViewportState,
} from '../dialog/types.js';

export type AlertDialogRootChangeEventReason = DialogRootChangeEventReason;
export type AlertDialogRootChangeEventDetails = DialogRootChangeEventDetails;
export type AlertDialogRootProps<Payload = unknown> = Omit<
  DialogRootProps<Payload>,
  'modal' | 'disablePointerDismissal' | 'role'
>;
export type AlertDialogTriggerState = DialogTriggerState;
export type AlertDialogTriggerProps<Payload = unknown> = DialogTriggerProps<Payload>;
export type AlertDialogPortalProps = DialogPortalProps;
export type AlertDialogBackdropState = DialogBackdropState;
export type AlertDialogBackdropProps = DialogBackdropProps;
export type AlertDialogViewportState = DialogViewportState;
export type AlertDialogViewportProps = DialogViewportProps;
export type AlertDialogPopupState = DialogPopupState;
export type AlertDialogPopupProps = DialogPopupProps;
export type AlertDialogTitleProps = DialogTitleProps;
export type AlertDialogDescriptionProps = DialogDescriptionProps;
export type AlertDialogCloseProps = DialogCloseProps;
