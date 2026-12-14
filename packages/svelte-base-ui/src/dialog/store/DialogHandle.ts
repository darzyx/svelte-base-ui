import { isDev } from '../../utils/env.js';
import { BasePopupHandle } from '../../utils/popups/popupHandle.js';
import { createNullDialogStore, type DialogStore } from './DialogStore.svelte.js';

export class DialogHandle<Payload = unknown> extends BasePopupHandle<
  DialogStore<Payload>,
  DialogStore<Payload>
> {
  constructor(componentName = 'Dialog') {
    super(createNullDialogStore<Payload>(), componentName, false);
  }

  open(triggerId?: string | null): void {
    this.openByTrigger(triggerId);
  }

  openWithPayload(payload: Payload): void {
    const attachedStore = this.attachedStore;
    if (attachedStore === null) {
      if (isDev()) {
        console.warn(
          'Base UI: DialogHandle.openWithPayload() was called while no root using this handle is mounted. ' +
            'The call and its payload were ignored; mount a root with this handle before opening it imperatively.',
        );
      }
      return;
    }
    attachedStore.openWithPayload(payload);
  }

  close(): void {
    this.closePopup();
  }

  get isOpen(): boolean {
    return this.attachedStore?.open ?? false;
  }

  get activeTriggerId(): string | null {
    return this.attachedStore?.activeTriggerId ?? null;
  }

  get payload(): Payload | undefined {
    return this.attachedStore?.payload;
  }
}

export function createDialogHandle<Payload = unknown>(): DialogHandle<Payload> {
  return new DialogHandle<Payload>('Dialog');
}
