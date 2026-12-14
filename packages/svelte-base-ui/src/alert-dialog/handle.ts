import { DialogHandle } from '../dialog/store/DialogHandle.js';

export class AlertDialogHandle<Payload = unknown> extends DialogHandle<Payload> {
  constructor() {
    super('AlertDialog');
  }
}

export function createAlertDialogHandle<Payload = unknown>(): AlertDialogHandle<Payload> {
  return new AlertDialogHandle<Payload>();
}
