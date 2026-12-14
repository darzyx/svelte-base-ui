export { default as Root } from './root/AlertDialogRoot.svelte';
export { default as Trigger } from '../dialog/trigger/DialogTrigger.svelte';
export { default as Portal } from '../dialog/portal/DialogPortal.svelte';
export { default as Backdrop } from '../dialog/backdrop/DialogBackdrop.svelte';
export { default as Viewport } from '../dialog/viewport/DialogViewport.svelte';
export { default as Popup } from '../dialog/popup/DialogPopup.svelte';
export { default as Title } from '../dialog/title/DialogTitle.svelte';
export { default as Description } from '../dialog/description/DialogDescription.svelte';
export { default as Close } from '../dialog/close/DialogClose.svelte';
export {
  AlertDialogHandle as Handle,
  createAlertDialogHandle as createHandle,
} from './handle.js';
