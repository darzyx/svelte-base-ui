import { DialogHandle } from '../dialog/store/DialogHandle.js';

export class DrawerHandle<Payload = unknown> extends DialogHandle<Payload> {
  constructor() {
    super('Drawer');
  }
}

export function createDrawerHandle<Payload = unknown>(): DrawerHandle<Payload> {
  return new DrawerHandle<Payload>();
}
