import { BasePopupHandle } from '../../utils/popups/popupHandle.js';
import { createNullTooltipStore, type TooltipStore } from './TooltipStore.svelte.js';

export class TooltipHandle<Payload = unknown> extends BasePopupHandle<
  TooltipStore<Payload>,
  TooltipStore<Payload>
> {
  constructor() {
    super(createNullTooltipStore<Payload>(), 'Tooltip', true);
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

export function createTooltipHandle<Payload = unknown>(): TooltipHandle<Payload> {
  return new TooltipHandle<Payload>();
}
