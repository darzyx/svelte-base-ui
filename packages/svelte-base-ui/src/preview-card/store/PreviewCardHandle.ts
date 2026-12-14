import { BasePopupHandle } from '../../utils/popups/popupHandle.js';
import { createNullPreviewCardStore, type PreviewCardStore } from './PreviewCardStore.svelte.js';

export class PreviewCardHandle<Payload = unknown> extends BasePopupHandle<
  PreviewCardStore<Payload>,
  PreviewCardStore<Payload>
> {
  constructor() {
    super(createNullPreviewCardStore<Payload>(), 'PreviewCard', true);
  }

  open(triggerId: string): void {
    this.openByTrigger(triggerId);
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

export function createPreviewCardHandle<Payload = unknown>(): PreviewCardHandle<Payload> {
  return new PreviewCardHandle<Payload>();
}
