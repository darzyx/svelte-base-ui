import { flushSync, untrack } from 'svelte';
import type { Middleware } from '@floating-ui/dom';
import { FloatingRootStore } from '../../floating/FloatingRootStore.svelte.js';
import type { TransitionStatus } from '../../internals/createTransitionStatus.svelte.js';
import { REASONS } from '../../internals/reasons.js';
import { PopupTriggerMap } from '../../utils/popups/popupTriggerMap.js';
import { attachPreventUnmountOnClose } from '../../utils/popups/popupOpenState.js';
import type {
  TooltipInstantType,
  TooltipRootChangeEventDetails,
  TooltipRootChangeEventReason,
} from '../types.js';

export interface TooltipStoreOptions<Payload = unknown> {
  open: () => boolean;
  mounted: () => boolean;
  transitionStatus: () => TransitionStatus;
  disabled: () => boolean;
  disableHoverablePopup: () => boolean;
  trackCursorAxis: () => 'none' | 'x' | 'y' | 'both';
  floatingId: () => string;
  onOpenChange: (open: boolean, eventDetails: TooltipRootChangeEventDetails) => void;
  commitOpen: (open: boolean) => void;
  onOpenChangeComplete?: (open: boolean) => void;
  onForceUnmount: () => void;
  onActiveTriggerChange?: (triggerId: string | null) => void;
  initialTriggerId?: string | null;
  _payloadType?: Payload;
}

export class TooltipStore<Payload = unknown> {
  readonly context: {
    readonly triggerElements: PopupTriggerMap;
    readonly payloads: Map<string, Payload | undefined>;
    readonly onOpenChangeComplete?: ((open: boolean) => void) | undefined;
  };

  readonly floatingRootContext: FloatingRootStore;

  #options: TooltipStoreOptions<Payload>;
  #activeTriggerId = $state<string | null>(null);
  #activeTriggerElement = $state.raw<Element | null>(null);
  #payload = $state.raw<Payload | undefined>(undefined);
  #lastOpenChangeReason = $state<TooltipRootChangeEventReason | null>(null);
  #instantType = $state<TooltipInstantType>(undefined);
  #closeDelay = $state(0);
  #popupElement = $state.raw<HTMLElement | null>(null);
  #positionerElement = $state.raw<HTMLElement | null>(null);
  #adaptiveOrigin = $state.raw<Middleware | undefined>(undefined);
  #preventUnmountingOnClose = $state(false);
  #triggerInteractionProps = $state.raw<Record<string, any>>({});
  #floatingInteractionProps = $state.raw<Record<string, any>>({});

  constructor(options: TooltipStoreOptions<Payload>) {
    this.#options = options;
    this.#activeTriggerId = options.initialTriggerId ?? null;

    const triggerElements = new PopupTriggerMap();
    this.context = {
      triggerElements,
      payloads: new Map(),
      onOpenChangeComplete: options.onOpenChangeComplete,
    };

    this.floatingRootContext = new FloatingRootStore({
      open: options.open,
      transitionStatus: options.transitionStatus,
      floatingId: () => this.floatingId,
      triggerElements,
      nested: false,
      syncOnly: true,
      onOpenChange: (nextOpen, details) => {
        this.setOpen(nextOpen, details as TooltipRootChangeEventDetails);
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

  get disabled(): boolean {
    return this.#options.disabled();
  }

  get disableHoverablePopup(): boolean {
    return this.#options.disableHoverablePopup();
  }

  get trackCursorAxis(): 'none' | 'x' | 'y' | 'both' {
    return this.#options.trackCursorAxis();
  }

  #customPopupId = $state<string | undefined>(undefined);

  get floatingId(): string {
    return this.#customPopupId ?? this.#options.floatingId();
  }

  setPopupId(id: string | undefined): void {
    untrack(() => {
      this.#customPopupId = id;
    });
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

  get lastOpenChangeReason(): TooltipRootChangeEventReason | null {
    return this.#lastOpenChangeReason;
  }

  get instantType(): TooltipInstantType {
    return this.#instantType;
  }

  setInstantType(val: TooltipInstantType): void {
    untrack(() => {
      this.#instantType = val;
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

  get popupElement(): HTMLElement | null {
    return this.#popupElement;
  }

  setPopupElement(el: HTMLElement | null): void {
    untrack(() => {
      this.#popupElement = el;
    });
  }

  get positionerElement(): HTMLElement | null {
    return this.#positionerElement;
  }

  setPositionerElement(el: HTMLElement | null): void {
    untrack(() => {
      this.#positionerElement = el;
    });
  }

  get adaptiveOrigin(): Middleware | undefined {
    return this.#adaptiveOrigin;
  }

  setAdaptiveOrigin(val: Middleware | undefined): void {
    untrack(() => {
      this.#adaptiveOrigin = val;
    });
  }

  get preventUnmountingOnClose(): boolean {
    return this.#preventUnmountingOnClose;
  }

  setPreventUnmountingOnClose(val: boolean): void {
    untrack(() => {
      this.#preventUnmountingOnClose = val;
    });
  }

  get triggerInteractionProps(): Record<string, any> {
    return this.#triggerInteractionProps;
  }

  setTriggerInteractionProps(props: Record<string, any>): void {
    untrack(() => {
      this.#triggerInteractionProps = props;
    });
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
      if (
        this.#activeTriggerId === id ||
        (!this.#activeTriggerElement && this.context.triggerElements.size === 1)
      ) {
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

  clearAfterUnmount(): void {
    untrack(() => {
      this.#preventUnmountingOnClose = false;
      this.#activeTriggerId = null;
      if (this.context.triggerElements.size === 1) {
        const only = this.context.triggerElements.entries().next();
        if (!only.done) {
          this.#activeTriggerElement = only.value[1];
        }
      } else {
        this.#activeTriggerElement = null;
      }
    });
  }

  setOpen = (
    nextOpen: boolean,
    eventDetails: Omit<TooltipRootChangeEventDetails, 'preventUnmountOnClose'> & {
      preventUnmountOnClose?: () => void;
    },
  ): void => {
    if (nextOpen && this.disabled) {
      return;
    }

    const shouldPreventUnmountOnClose = attachPreventUnmountOnClose(eventDetails);
    const details = eventDetails as TooltipRootChangeEventDetails;

    this.#options.onOpenChange(nextOpen, details);
    if (details.isCanceled) {
      return;
    }

    // Dispatch BEFORE updating `open` so `syncOpenEvent` sees the old open state.
    this.floatingRootContext.dispatchOpenChange(nextOpen, details);

    const triggerEl = details.trigger;
    let resolvedTriggerId: string | null = triggerEl?.id ?? null;
    if (triggerEl) {
      for (const [id, el] of this.context.triggerElements.entries()) {
        if (el === triggerEl) {
          resolvedTriggerId = id;
          break;
        }
      }
    }

    const changeState = () => {
      if (nextOpen) {
        this.#preventUnmountingOnClose = false;
      } else if (shouldPreventUnmountOnClose()) {
        this.#preventUnmountingOnClose = true;
      }
      this.#lastOpenChangeReason = details.reason;
      if (triggerEl || nextOpen) {
        if (triggerEl) {
          this.#activeTriggerElement = triggerEl;
          this.floatingRootContext.setDomReferenceElement(triggerEl);
        }
        if (resolvedTriggerId !== null) {
          this.#activeTriggerId = resolvedTriggerId;
          this.#payload = this.context.payloads.get(resolvedTriggerId);
          this.#options.onActiveTriggerChange?.(resolvedTriggerId);
        }
      }
      this.#options.commitOpen(nextOpen);
    };

    if (details.reason === REASONS.triggerHover) {
      flushSync(changeState);
    } else {
      changeState();
    }

    if (details.reason === REASONS.triggerFocus) {
      this.#instantType = 'focus';
    } else if (!nextOpen && details.reason === REASONS.escapeKey) {
      this.#instantType = 'dismiss';
    } else if (this.#instantType !== 'delay') {
      this.#instantType = undefined;
    }
  };

  forceUnmount(): void {
    this.#options.onForceUnmount();
  }
}

export function createNullTooltipStore<Payload = unknown>(): TooltipStore<Payload> {
  return new TooltipStore<Payload>({
    open: () => false,
    mounted: () => false,
    transitionStatus: () => undefined,
    disabled: () => false,
    disableHoverablePopup: () => false,
    trackCursorAxis: () => 'none',
    floatingId: () => '',
    onOpenChange: () => {},
    commitOpen: () => {},
    onForceUnmount: () => {},
  });
}
