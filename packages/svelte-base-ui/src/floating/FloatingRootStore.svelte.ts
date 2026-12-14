import { untrack } from 'svelte';
import type { BaseUIChangeEventDetails } from '../internals/createBaseUIEventDetails.js';
import type { TransitionStatus } from '../internals/createTransitionStatus.svelte.js';
import { PopupTriggerMap } from '../utils/popups/popupTriggerMap.js';
import type {
  ContextData,
  FloatingEvents,
  FloatingRootContext,
  FloatingUIOpenChangeDetails,
  ReferenceType,
} from './types.js';
import { createEventEmitter } from './utils/createEventEmitter.js';
import { isClickLikeEvent } from './utils/event.js';

export interface FloatingRootStoreOptions {
  open?: () => boolean;
  transitionStatus?: () => TransitionStatus | undefined;
  floatingId?: () => string | undefined;
  triggerElements?: PopupTriggerMap | undefined;
  syncOnly?: boolean | undefined;
  nested?: boolean | undefined;
  onOpenChange?: ((open: boolean, eventDetails: BaseUIChangeEventDetails<any>) => void) | undefined;
}

/**
 * Reactive Svelte 5 store coordinating floating element refs, open state,
 * events, and shared interaction data for a popup instance.
 */
export class FloatingRootStore implements FloatingRootContext {
  #openGetter: (() => boolean) | undefined;
  #transitionStatusGetter: (() => TransitionStatus | undefined) | undefined;
  #floatingIdGetter: (() => string | undefined) | undefined;
  #syncOnly: boolean;

  #localOpen = $state(false);
  #localTransitionStatus = $state<TransitionStatus | undefined>(undefined);
  #localFloatingId = $state<string | undefined>(undefined);

  #domReferenceElement = $state.raw<Element | null>(null);
  #referenceElement = $state.raw<ReferenceType | null>(null);
  #floatingElement = $state.raw<HTMLElement | null>(null);
  #positionReference = $state.raw<ReferenceType | null>(null);

  readonly context: {
    onOpenChange: ((open: boolean, eventDetails: BaseUIChangeEventDetails<any>) => void) | undefined;
    readonly dataRef: { current: ContextData };
    readonly events: FloatingEvents;
    nested: boolean;
    readonly triggerElements: PopupTriggerMap;
  };

  constructor(options: FloatingRootStoreOptions = {}) {
    this.#openGetter = options.open;
    this.#transitionStatusGetter = options.transitionStatus;
    this.#floatingIdGetter = options.floatingId;
    this.#syncOnly = options.syncOnly ?? false;

    this.context = {
      onOpenChange: options.onOpenChange,
      dataRef: { current: {} },
      events: createEventEmitter(),
      nested: options.nested ?? false,
      triggerElements: options.triggerElements ?? new PopupTriggerMap(),
    };
  }

  get open(): boolean {
    return this.#openGetter ? this.#openGetter() : this.#localOpen;
  }

  set open(val: boolean) {
    this.#localOpen = val;
  }

  get transitionStatus(): TransitionStatus | undefined {
    return this.#transitionStatusGetter
      ? this.#transitionStatusGetter()
      : this.#localTransitionStatus;
  }

  set transitionStatus(val: TransitionStatus | undefined) {
    this.#localTransitionStatus = val;
  }

  get floatingId(): string | undefined {
    return this.#floatingIdGetter ? this.#floatingIdGetter() : this.#localFloatingId;
  }

  set floatingId(val: string | undefined) {
    this.#localFloatingId = val;
  }

  get domReferenceElement(): Element | null {
    return this.#domReferenceElement;
  }

  get referenceElement(): ReferenceType | null {
    return this.#positionReference ?? this.#referenceElement;
  }

  get floatingElement(): HTMLElement | null {
    return this.#floatingElement;
  }

  get positionReference(): ReferenceType | null {
    return this.#positionReference;
  }

  setPositionReference = (node: ReferenceType | null): void => {
    untrack(() => {
      this.#positionReference = node;
    });
  };

  setReferenceElement = (node: ReferenceType | null): void => {
    untrack(() => {
      this.#referenceElement = node;
      if (node === null || node instanceof Element) {
        this.#domReferenceElement = node;
      }
    });
  };

  setDomReferenceElement = (node: Element | null): void => {
    untrack(() => {
      this.#domReferenceElement = node;
      if (this.#referenceElement === null || this.#referenceElement instanceof Element) {
        this.#referenceElement = node;
      }
    });
  };

  setFloatingElement = (node: HTMLElement | null): void => {
    untrack(() => {
      this.#floatingElement = node;
    });
  };

  resetElements = (): void => {
    untrack(() => {
      this.#referenceElement = null;
      this.#floatingElement = null;
      this.#domReferenceElement = null;
      this.#positionReference = null;
    });
  };

  syncOpenEvent = (newOpen: boolean, event: Event | undefined): void => {
    if (
      !newOpen ||
      !this.open ||
      (event != null && isClickLikeEvent(event))
    ) {
      this.context.dataRef.current.openEvent = newOpen ? event : undefined;
    }
  };

  dispatchOpenChange = (
    newOpen: boolean,
    eventDetails: BaseUIChangeEventDetails<any>,
  ): void => {
    this.syncOpenEvent(newOpen, eventDetails.event);

    const details: FloatingUIOpenChangeDetails = {
      open: newOpen,
      reason: eventDetails.reason,
      nativeEvent: eventDetails.event,
      nested: this.context.nested,
      triggerElement: eventDetails.trigger,
    };

    this.context.events.emit('openchange', details);
  };

  setOpen = (newOpen: boolean, eventDetails: BaseUIChangeEventDetails<any>): void => {
    if (this.#syncOnly) {
      this.context.onOpenChange?.(newOpen, eventDetails);
      return;
    }

    this.dispatchOpenChange(newOpen, eventDetails);
    this.context.onOpenChange?.(newOpen, eventDetails);
  };
}
