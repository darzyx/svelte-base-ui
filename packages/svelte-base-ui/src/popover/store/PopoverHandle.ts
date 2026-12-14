import { BasePopupHandle } from '../../utils/popups/popupHandle.js';
import { createNullPopoverStore, type PopoverStore } from './PopoverStore.svelte.js';

/**
 * Controls a Popover imperatively and associates detached `Popover.Trigger` components
 * with a `Popover.Root`. Create one with `Popover.createHandle()`.
 */
export class PopoverHandle<Payload = unknown> extends BasePopupHandle<
  PopoverStore<Payload>,
  PopoverStore<Payload>
> {
  constructor() {
    super(createNullPopoverStore<Payload>(), 'Popover', true);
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

/**
 * Creates a new handle to connect a `Popover.Root` with detached `Popover.Trigger` components.
 */
export function createPopoverHandle<Payload = unknown>(): PopoverHandle<Payload> {
  return new PopoverHandle<Payload>();
}
