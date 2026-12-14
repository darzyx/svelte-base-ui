import { untrack } from 'svelte';
import { FloatingRootStore } from '../../floating/FloatingRootStore.svelte.js';
import type { InteractionType } from '../../floating/types.js';
import { FloatingTreeStore } from '../../floating/FloatingTreeStore.js';
import type { TransitionStatus } from '../../internals/createTransitionStatus.svelte.js';
import type { BaseUIChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
import { PopupTriggerMap } from '../../utils/popups/popupTriggerMap.js';
import type {
  PopoverInstantType,
  PopoverRootChangeEventDetails,
  PopoverRootChangeEventReason,
} from '../types.js';

export interface PopoverStoreOptions<Payload = unknown> {
  open: () => boolean;
  mounted: () => boolean;
  transitionStatus: () => TransitionStatus;
  modal: () => boolean | 'trap-focus';
  disabled: () => boolean;
  nested: () => boolean;
  floatingId: () => string;
  onOpenChange: (open: boolean, eventDetails: PopoverRootChangeEventDetails) => void;
  onOpenChangeComplete?: (open: boolean) => void;
  onForceUnmount: () => void;
  onActiveTriggerChange?: (triggerId: string | null) => void;
  initialTriggerId?: string | null;
  _payloadType?: Payload;
}

export class PopoverStore<Payload = unknown> {
  readonly context: {
    readonly triggerElements: PopupTriggerMap;
    readonly payloads: Map<string, Payload | undefined>;
    readonly onOpenChangeComplete?: ((open: boolean) => void) | undefined;
    readonly floatingTreeRoot: FloatingTreeStore;
    beforeTriggerFocusGuardEl: HTMLSpanElement | null;
    beforeContentFocusGuardEl: HTMLSpanElement | null;
    triggerFocusTargetEl: HTMLElement | null;
  };

  readonly floatingRootContext: FloatingRootStore;

  #options: PopoverStoreOptions<Payload>;
  #activeTriggerId = $state<string | null>(null);
  #activeTriggerElement = $state.raw<Element | null>(null);
  #payload = $state.raw<Payload | undefined>(undefined);
  #openChangeReason = $state<PopoverRootChangeEventReason | null>(null);
  #openMethod = $state<InteractionType | null>(null);
  #instantType = $state<PopoverInstantType>(undefined);
  #titleElementId = $state<string | undefined>(undefined);
  #descriptionElementId = $state<string | undefined>(undefined);
  #popupElement = $state.raw<HTMLElement | null>(null);
  #openOnHover = $state(false);
  #closeDelay = $state(0);
  #closePartCount = $state(0);
  #floatingInteractionProps = $state.raw<Record<string, any>>({});

  constructor(options: PopoverStoreOptions<Payload>) {
    this.#options = options;
    this.#activeTriggerId = options.initialTriggerId ?? null;

    const triggerElements = new PopupTriggerMap();
    this.context = {
      triggerElements,
      payloads: new Map(),
      onOpenChangeComplete: options.onOpenChangeComplete,
      floatingTreeRoot: new FloatingTreeStore(),
      beforeTriggerFocusGuardEl: null,
      beforeContentFocusGuardEl: null,
      triggerFocusTargetEl: null,
    };

    this.floatingRootContext = new FloatingRootStore({
      open: options.open,
      transitionStatus: options.transitionStatus,
      floatingId: options.floatingId,
      triggerElements,
      nested: options.nested(),
      syncOnly: true,
      onOpenChange: (nextOpen, details) => {
        this.setOpen(nextOpen, details as PopoverRootChangeEventDetails);
      },
    });
  }

  get open(): boolean {
    return this.#options.open();
  }

  get mounted(): boolean {
    return this.#options.mounted();
  }

  get transitionStatus(): TransitionStatus {
    return this.#options.transitionStatus();
  }

  get modal(): boolean | 'trap-focus' {
    return this.#options.modal();
  }

  get disabled(): boolean {
    return this.#options.disabled();
  }

  get nested(): boolean {
    return this.#options.nested();
  }

  get floatingId(): string {
    return this.#options.floatingId();
  }

  get activeTriggerId(): string | null {
    return this.#activeTriggerId;
  }

  get activeTriggerElement(): Element | null {
    return this.#activeTriggerElement;
  }

  get payload(): Payload | undefined {
    return this.#payload;
  }

  get openChangeReason(): PopoverRootChangeEventReason | null {
    return this.#openChangeReason;
  }

  get openMethod(): InteractionType | null {
    return this.#openMethod;
  }

  set openMethod(val: InteractionType | null) {
    this.#openMethod = val;
  }

  get instantType(): PopoverInstantType {
    return this.#instantType;
  }

  set instantType(val: PopoverInstantType) {
    this.#instantType = val;
  }

  get titleElementId(): string | undefined {
    return this.#titleElementId;
  }

  set titleElementId(val: string | undefined) {
    this.#titleElementId = val;
  }

  get descriptionElementId(): string | undefined {
    return this.#descriptionElementId;
  }

  set descriptionElementId(val: string | undefined) {
    this.#descriptionElementId = val;
  }

  get popupElement(): HTMLElement | null {
    return this.#popupElement;
  }

  setPopupElement(el: HTMLElement | null): void {
    untrack(() => {
      this.#popupElement = el;
    });
  }

  get openOnHover(): boolean {
    return this.#openOnHover;
  }

  setOpenOnHover(val: boolean): void {
    untrack(() => {
      this.#openOnHover = val;
    });
  }

  get closeDelay(): number {
    return this.#closeDelay;
  }

  setCloseDelay(val: number): void {
    untrack(() => {
      this.#closeDelay = val;
    });
  }

  get hasClosePart(): boolean {
    return this.#closePartCount > 0;
  }

  registerClosePart(): () => void {
    untrack(() => {
      this.#closePartCount += 1;
    });
    return () => {
      untrack(() => {
        this.#closePartCount = Math.max(0, this.#closePartCount - 1);
      });
    };
  }

  get floatingInteractionProps(): Record<string, any> {
    return this.#floatingInteractionProps;
  }

  setFloatingInteractionProps(props: Record<string, any>): void {
    untrack(() => {
      this.#floatingInteractionProps = props;
    });
  }

  registerTrigger(id: string, element: Element, payload: Payload | undefined): () => void {
    this.context.triggerElements.add(id, element);
    this.context.payloads.set(id, payload);

    untrack(() => {
      if (this.#activeTriggerId === id || (!this.#activeTriggerElement && this.context.triggerElements.size === 1)) {
        this.#activeTriggerElement = element;
        this.floatingRootContext.setDomReferenceElement(element);
        if (this.#activeTriggerId === id) {
          this.#payload = payload;
        }
      }
    });

    return () => {
      this.context.triggerElements.delete(id);
      this.context.payloads.delete(id);
      untrack(() => {
        if (this.#activeTriggerElement === element) {
          this.#activeTriggerElement = null;
          this.floatingRootContext.setDomReferenceElement(null);
        }
      });
    };
  }

  updateTriggerPayload(id: string, payload: Payload | undefined): void {
    this.context.payloads.set(id, payload);
    if (this.#activeTriggerId === id) {
      untrack(() => {
        this.#payload = payload;
      });
    }
  }

  setActiveTriggerById(id: string | null): void {
    untrack(() => {
      this.#activeTriggerId = id;
      if (id == null) {
        this.#payload = undefined;
        return;
      }
      const el = this.context.triggerElements.getById(id) ?? null;
      if (el) {
        this.#activeTriggerElement = el;
        this.floatingRootContext.setDomReferenceElement(el);
      }
      this.#payload = this.context.payloads.get(id);
    });
  }

  setOpen = (
    nextOpen: boolean,
    eventDetails: BaseUIChangeEventDetails<PopoverRootChangeEventReason>,
  ): void => {
    if (nextOpen && this.disabled) {
      return;
    }

    const triggerEl = eventDetails.trigger;
    let resolvedTriggerId: string | null = this.#activeTriggerId;
    if (triggerEl) {
      for (const [id, el] of this.context.triggerElements.entries()) {
        if (el === triggerEl) {
          resolvedTriggerId = id;
          break;
        }
      }
    }

    this.#options.onOpenChange(nextOpen, eventDetails);
    if (eventDetails.isCanceled) {
      return;
    }

    this.#openChangeReason = nextOpen ? eventDetails.reason : null;
    if (nextOpen && triggerEl) {
      this.#activeTriggerElement = triggerEl;
      this.floatingRootContext.setDomReferenceElement(triggerEl);
      if (resolvedTriggerId !== null) {
        this.#activeTriggerId = resolvedTriggerId;
        this.#payload = this.context.payloads.get(resolvedTriggerId);
        this.#options.onActiveTriggerChange?.(resolvedTriggerId);
      }
    } else if (!nextOpen) {
      this.#instantType = undefined;
    }

    this.floatingRootContext.dispatchOpenChange(nextOpen, eventDetails);
  };

  forceUnmount(): void {
    this.#options.onForceUnmount();
  }
}

export function createNullPopoverStore<Payload = unknown>(): PopoverStore<Payload> {
  return new PopoverStore<Payload>({
    open: () => false,
    mounted: () => false,
    transitionStatus: () => undefined,
    modal: () => false,
    disabled: () => false,
    nested: () => false,
    floatingId: () => '',
    onOpenChange: () => {},
    onForceUnmount: () => {},
  });
}
