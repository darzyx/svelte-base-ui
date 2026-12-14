import { flushSync, untrack } from 'svelte';
import type { Middleware } from '@floating-ui/dom';
import { Timeout } from '../../utils/timeout.svelte.js';
import { FloatingRootStore } from '../../floating/FloatingRootStore.svelte.js';
import type { InteractionType } from '../../floating/types.js';
import { FloatingTreeStore } from '../../floating/FloatingTreeStore.js';
import type { TransitionStatus } from '../../internals/createTransitionStatus.svelte.js';
import type { BaseUIChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
import { REASONS } from '../../internals/reasons.js';
import { PopupTriggerMap } from '../../utils/popups/popupTriggerMap.js';
import {
  attachPreventUnmountOnClose,
  PATIENT_CLICK_THRESHOLD,
} from '../../utils/popups/popupOpenState.js';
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
  nested: () => boolean;
  floatingId: () => string;
  onOpenChange: (open: boolean, eventDetails: PopoverRootChangeEventDetails) => void;
  commitOpen: (open: boolean) => void;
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
    readonly stickIfOpenTimeout: Timeout;
    stickIfOpen: boolean;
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
  #positionerElement = $state.raw<HTMLElement | null>(null);
  #adaptiveOrigin = $state.raw<Middleware | undefined>(undefined);
  #disabled = $state(false);
  #openOnHover = $state(false);
  #closeDelay = $state(0);
  #closePartCount = $state(0);
  #focusManagerModal = $state(false);
  #preventUnmountingOnClose = $state(false);
  #floatingInteractionProps = $state.raw<Record<string, any>>({});
  #triggerInteractionProps = $state.raw<Record<string, any>>({});

  constructor(options: PopoverStoreOptions<Payload>) {
    this.#options = options;
    this.#activeTriggerId = options.initialTriggerId ?? null;

    const triggerElements = new PopupTriggerMap();
    this.context = {
      triggerElements,
      payloads: new Map(),
      onOpenChangeComplete: options.onOpenChangeComplete,
      floatingTreeRoot: new FloatingTreeStore(),
      stickIfOpenTimeout: new Timeout(),
      stickIfOpen: true,
      beforeTriggerFocusGuardEl: null,
      beforeContentFocusGuardEl: null,
      triggerFocusTargetEl: null,
    };

    this.floatingRootContext = new FloatingRootStore({
      open: options.open,
      transitionStatus: options.transitionStatus,
      floatingId: () => this.floatingId,
      triggerElements,
      nested: options.nested(),
      syncOnly: true,
      onOpenChange: (nextOpen, details) => {
        this.setOpen(nextOpen, details as BaseUIChangeEventDetails<PopoverRootChangeEventReason>);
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
    return this.#disabled;
  }

  setDisabled(val: boolean): void {
    untrack(() => {
      this.#disabled = val;
    });
  }

  get nested(): boolean {
    return this.#options.nested();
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

  get openChangeReason(): PopoverRootChangeEventReason | null {
    return this.#openChangeReason;
  }

  setOpenChangeReason(val: PopoverRootChangeEventReason | null): void {
    untrack(() => {
      this.#openChangeReason = val;
    });
  }

  get openMethod(): InteractionType | null {
    return this.#openMethod;
  }

  set openMethod(val: InteractionType | null) {
    untrack(() => {
      this.#openMethod = val;
    });
  }

  get rawInstantType(): PopoverInstantType {
    return this.#instantType;
  }

  get instantType(): PopoverInstantType {
    return this.#instantType === 'trigger-change' && !this.open ? undefined : this.#instantType;
  }

  setInstantType(val: PopoverInstantType): void {
    untrack(() => {
      this.#instantType = val;
    });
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

  get focusManagerModal(): boolean {
    return this.#focusManagerModal;
  }

  setFocusManagerModal(val: boolean): void {
    untrack(() => {
      this.#focusManagerModal = val;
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

  get floatingInteractionProps(): Record<string, any> {
    return this.#floatingInteractionProps;
  }

  setFloatingInteractionProps(props: Record<string, any>): void {
    untrack(() => {
      this.#floatingInteractionProps = props;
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
        if (this.#activeTriggerId === id || (this.open && this.#activeTriggerId == null)) {
          this.#activeTriggerId = id;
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
      this.context.stickIfOpen = true;
      this.#openChangeReason = null;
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
    eventDetails: Omit<PopoverRootChangeEventDetails, 'preventUnmountOnClose'> & {
      preventUnmountOnClose?: () => void;
    },
  ): void => {
    const isHover = eventDetails.reason === REASONS.triggerHover;
    const isKeyboardClick =
      eventDetails.reason === REASONS.triggerPress &&
      (eventDetails.event as MouseEvent | undefined)?.detail === 0;
    const isDismissClose =
      !nextOpen && (eventDetails.reason === REASONS.escapeKey || eventDetails.reason == null);

    const shouldPreventUnmountOnClose = attachPreventUnmountOnClose(eventDetails);

    if (
      !nextOpen &&
      eventDetails.reason === REASONS.closePress &&
      eventDetails.trigger == null &&
      (this.#activeTriggerId != null || this.#activeTriggerElement != null)
    ) {
      eventDetails.trigger =
        (this.#activeTriggerId != null
          ? this.context.triggerElements.getById(this.#activeTriggerId)
          : undefined) ??
        this.#activeTriggerElement ??
        undefined;
    }

    const wasOpen = this.open;
    const details = eventDetails as PopoverRootChangeEventDetails;
    this.#options.onOpenChange(nextOpen, details);

    if (details.isCanceled) {
      return;
    }

    // In Svelte 5, controlled `onOpenChange` callbacks mutate `$state` synchronously, so
    // `this.open` may already be `true` before `dispatchOpenChange` runs `syncOpenEvent`.
    // Record `openEvent` using `wasOpen` so hover-opened controlled popovers still know they
    // were opened by hover.
    if (!wasOpen && nextOpen && details.event != null) {
      this.floatingRootContext.context.dataRef.current.openEvent = details.event;
    }

    // Dispatch BEFORE mutating `open` so `syncOpenEvent` sees the previous open state
    // and records `dataRef.current.openEvent` for hover opens.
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

      this.#openChangeReason = details.reason;

      if (resolvedTriggerId !== null || nextOpen) {
        if (triggerEl) {
          this.#activeTriggerElement = triggerEl;
          this.floatingRootContext.setDomReferenceElement(triggerEl);
        }
        if (resolvedTriggerId !== null) {
          this.#activeTriggerId = resolvedTriggerId;
          this.#payload = this.context.payloads.get(resolvedTriggerId);
          this.#options.onActiveTriggerChange?.(resolvedTriggerId);
        } else if (nextOpen && !triggerEl) {
          this.#activeTriggerId = null;
          this.#payload = undefined;
        }
      }

      this.#options.commitOpen(nextOpen);
    };

    if (isHover) {
      this.context.stickIfOpen = true;
      this.context.stickIfOpenTimeout.start(PATIENT_CLICK_THRESHOLD, () => {
        this.context.stickIfOpen = false;
      });
      flushSync(changeState);
    } else {
      changeState();
    }

    let nextInstantType: PopoverInstantType;
    if (isKeyboardClick) {
      nextInstantType = 'click';
    } else if (isDismissClose) {
      nextInstantType = 'dismiss';
    } else if (details.reason === REASONS.focusOut) {
      nextInstantType = 'focus';
    }
    this.#instantType = nextInstantType;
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
    nested: () => false,
    floatingId: () => '',
    onOpenChange: () => {},
    commitOpen: () => {},
    onForceUnmount: () => {},
  });
}
