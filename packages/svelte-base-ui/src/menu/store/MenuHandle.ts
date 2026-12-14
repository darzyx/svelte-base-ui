import { BasePopupHandle } from '../../utils/popups/popupHandle.js';
import { createNullMenuStore, type MenuStore } from './MenuStore.svelte.js';

export class MenuHandle<Payload = unknown> extends BasePopupHandle<
  MenuStore<Payload>,
  MenuStore<Payload>
> {
  constructor() {
    super(createNullMenuStore<Payload>(), 'Menu', true);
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

export function createMenuHandle<Payload = unknown>(): MenuHandle<Payload> {
  return new MenuHandle<Payload>();
}
