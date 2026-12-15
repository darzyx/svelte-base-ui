import { DialogHandle } from '../dialog/store/DialogHandle.js';

export class AlertDialogHandle<Payload = unknown> extends DialogHandle<Payload> {
  // Nominal brand so a regular DialogHandle cannot be passed to AlertDialog.Root/Trigger.
  declare readonly __alertDialogHandleBrand: true;

  constructor() {
    super('AlertDialog');
  }
}

export function createAlertDialogHandle<Payload = unknown>(): AlertDialogHandle<Payload> {
  return new AlertDialogHandle<Payload>();
}
