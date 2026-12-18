import { flushSync, untrack } from 'svelte';
import type { Middleware } from '@floating-ui/dom';
import { ownerDocument } from '../../utils/owner.js';
import { FloatingRootStore } from '../../floating/FloatingRootStore.svelte.js';
import type { HoverInteraction } from '../../floating/interactions/createHover.svelte.js';
import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
import type { TransitionStatus } from '../../internals/createTransitionStatus.svelte.js';
import { REASONS } from '../../internals/reasons.js';
import { PopupTriggerMap } from '../../utils/popups/popupTriggerMap.js';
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
  #resolvedActiveTriggerId: string | null = null;
  #payload = $state.raw<Payload | undefined>(undefined);
  #lastOpenChangeReason = $state<TooltipRootChangeEventReason | null>(null);
  #instantType = $state<TooltipInstantType>(undefined);
  #isInstantPhase = $state(false);
  #closeOnClick = $state(true);
  #closeDelay: number | (() => number) = 0;
  #popupElement = $state.raw<HTMLElement | null>(null);
  #positionerElement = $state.raw<HTMLElement | null>(null);
  #adaptiveOrigin = $state.raw<Middleware | undefined>(undefined);
  #preventUnmountingOnClose = $state(false);
  #triggerInteractionProps = $state.raw<Record<string, any>>({});
  #floatingInteractionProps = $state.raw<Record<string, any>>({});
  #requestedOpen: boolean;
  #openSession: object = {};
  #appliedOpenProp: boolean | undefined = undefined;
  #hasAppliedOpenProp = false;
  #prevEffectiveOpen: boolean;

  constructor(options: TooltipStoreOptions<Payload>) {
    this.#options = options;
    this.#activeTriggerId = options.initialTriggerId ?? null;
    const initialOpen = untrack(() => options.open());
    this.#requestedOpen = initialOpen;
    this.#prevEffectiveOpen = initialOpen;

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

  get isOpenSync(): boolean {
    return this.#prevEffectiveOpen;
  }

  syncOpen(open: boolean): void {
    untrack(() => {
      if (!this.#prevEffectiveOpen && open) {
        this.#openSession = {};
      }
      this.#prevEffectiveOpen = open;
    });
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

  get defaultFloatingId(): string {
    return this.#options.floatingId();
  }

  get floatingId(): string | undefined {
    const id = this.#customPopupId !== undefined ? this.#customPopupId : this.#options.floatingId();
    return id || undefined;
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

  get isInstantPhase(): boolean {
    return this.#isInstantPhase;
  }

  setIsInstantPhase(val: boolean): void {
    untrack(() => {
      this.#isInstantPhase = val;
    });
  }

  get closeOnClick(): boolean {
    return this.#closeOnClick;
  }

  setCloseOnClick(val: boolean): void {
    untrack(() => {
      this.#closeOnClick = val;
    });
  }

  get closeDelay(): number {
    return typeof this.#closeDelay === 'function' ? this.#closeDelay() : this.#closeDelay;
  }

  setCloseDelay(val: number | (() => number)): void {
    this.#closeDelay = val;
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
      if (this.#activeTriggerId === id) {
        this.#resolvedActiveTriggerId = id;
        this.#activeTriggerElement = element;
        this.floatingRootContext.setDomReferenceElement(element);
        this.#payload = payload;
      } else if (
        this.#activeTriggerId == null &&
        this.open &&
        this.context.triggerElements.size === 1
      ) {
        this.#activeTriggerId = id;
        this.#resolvedActiveTriggerId = id;
        this.#activeTriggerElement = element;
        this.floatingRootContext.setDomReferenceElement(element);
        this.#payload = payload;
      } else if (!this.#activeTriggerElement && this.context.triggerElements.size === 1) {
        this.#activeTriggerElement = element;
        this.floatingRootContext.setDomReferenceElement(element);
      }
    });

    return () => {
      if (this.context.triggerElements.getById(id) === element) {
        this.context.triggerElements.delete(id);
        this.context.payloads.delete(id);
      }

      untrack(() => {
        const wasResolvedActive =
          this.open && this.#activeTriggerId === id && this.#resolvedActiveTriggerId === id;

        if (wasResolvedActive) {
          queueMicrotask(() => {
            if (
              this.open &&
              this.#activeTriggerId === id &&
              !this.context.triggerElements.getById(id)
            ) {
              const details = createChangeEventDetails(REASONS.none);
              this.setOpen(false, details);
              if (!details.isCanceled) {
                untrack(() => {
                  this.#activeTriggerId = null;
                  this.#activeTriggerElement = null;
                  this.#resolvedActiveTriggerId = null;
                  this.floatingRootContext.setDomReferenceElement(null);
                });
              }
            }
          });
          return;
        }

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

  syncImplicitActiveTrigger(): void {
    untrack(() => {
      if (!this.open) {
        this.#resolvedActiveTriggerId = null;
        return;
      }

      if (this.#activeTriggerId != null) {
        const el = this.context.triggerElements.getById(this.#activeTriggerId);
        if (el) {
          this.#resolvedActiveTriggerId = this.#activeTriggerId;
          if (this.#activeTriggerElement !== el) {
            this.#activeTriggerElement = el;
            this.floatingRootContext.setDomReferenceElement(el);
          }
        }
        return;
      }

      if (this.context.triggerElements.size === 1) {
        const only = this.context.triggerElements.entries().next();
        if (!only.done) {
          const [onlyId, onlyEl] = only.value;
          this.#activeTriggerId = onlyId;
          this.#resolvedActiveTriggerId = onlyId;
          this.#activeTriggerElement = onlyEl;
          this.floatingRootContext.setDomReferenceElement(onlyEl);
          this.#payload = this.context.payloads.get(onlyId);
        }
      } else {
        this.#payload = undefined;
      }
    });
  }

  setActiveTriggerById(id: string | null): void {
    untrack(() => {
      this.#activeTriggerId = id;
      if (id == null) {
        this.#resolvedActiveTriggerId = null;
        this.#payload = undefined;
        return;
      }
      const el = this.context.triggerElements.getById(id) ?? null;
      if (el) {
        this.#resolvedActiveTriggerId = id;
        this.#activeTriggerElement = el;
        this.floatingRootContext.setDomReferenceElement(el);
      } else {
        this.#resolvedActiveTriggerId = null;
      }
      this.#payload = this.context.payloads.get(id);
    });
  }

  applyOpenProp(openProp: boolean | undefined): void {
    untrack(() => {
      if (!this.#hasAppliedOpenProp) {
        this.#hasAppliedOpenProp = true;
        this.#appliedOpenProp = openProp;
        const effective = this.open;
        if (!this.#prevEffectiveOpen && effective) {
          this.#openSession = {};
        }
        this.#prevEffectiveOpen = effective;
        return;
      }

      const changed = openProp !== this.#appliedOpenProp;
      this.#appliedOpenProp = openProp;

      const effective = this.open;
      if (!this.#prevEffectiveOpen && effective) {
        this.#openSession = {};
      }
      this.#prevEffectiveOpen = effective;

      if (openProp === undefined || openProp === this.#requestedOpen) {
        return;
      }

      if (changed) {
        this.#instantType = undefined;
      }
      if (!openProp) {
        this.#requestedOpen = false;
      }
    });
  }

  clearAfterUnmount(): void {
    untrack(() => {
      this.#preventUnmountingOnClose = false;
      if (!this.#requestedOpen) {
        this.#activeTriggerId = null;
        this.#resolvedActiveTriggerId = null;
        this.#options.onActiveTriggerChange?.(null);
        if (this.context.triggerElements.size === 1) {
          const only = this.context.triggerElements.entries().next();
          if (!only.done) {
            this.#activeTriggerElement = only.value[1];
            this.floatingRootContext.setDomReferenceElement(only.value[1]);
          }
        } else {
          this.#activeTriggerElement = null;
        }
      }
    });
  }

  /**
   * Closes the tooltip because another tooltip in its delay group opened. A tooltip that is already
   * closing records the reason instead, so `Tooltip.Root` skips the rest of its exit transition.
   */
  closeForSibling = (): void => {
    if (!this.open && this.mounted) {
      untrack(() => {
        this.#lastOpenChangeReason = REASONS.none;
      });
    }
    this.setOpen(false, createChangeEventDetails(REASONS.none));
  };

  cancelPendingOpen(event: MouseEvent | PointerEvent): void {
    this.floatingRootContext.dispatchOpenChange(
      false,
      createChangeEventDetails(REASONS.triggerPress, event),
    );
  }

  #getHoverInteraction(): HoverInteraction | undefined {
    return (
      this.floatingRootContext.context.dataRef.current as {
        hoverInteractionState?: HoverInteraction | undefined;
      }
    ).hoverInteractionState;
  }

  #cancelPendingHoverOpen(): void {
    const hoverState = this.#getHoverInteraction();
    if (!hoverState) {
      return;
    }
    hoverState.openChangeTimeout.clear();
    hoverState.restTimeout.clear();
    hoverState.restTimeoutPending = false;
  }

  #cancelHoverOnDroppedClose(): void {
    const hoverState = this.#getHoverInteraction();
    if (!hoverState) {
      return;
    }
    if (hoverState.handler) {
      ownerDocument(this.floatingRootContext.domReferenceElement).removeEventListener(
        'mousemove',
        hoverState.handler,
      );
      hoverState.handler = undefined;
    }
    hoverState.openChangeTimeout.clear();
    hoverState.restTimeout.clear();
    hoverState.restTimeoutPending = false;
    hoverState.blockMouseMove = true;
  }

  setOpen = (
    nextOpen: boolean,
    eventDetails: Omit<TooltipRootChangeEventDetails, 'preventUnmountOnClose'> & {
      preventUnmountOnClose?: () => void;
    },
  ): void => {
    const wasOpen = this.open;
    const details = eventDetails as TooltipRootChangeEventDetails;

    if (!nextOpen && !this.#requestedOpen && !wasOpen) {
      this.#cancelHoverOnDroppedClose();
      return;
    }

    if (nextOpen && this.disabled) {
      return;
    }

    if (!nextOpen && details.trigger == null) {
      const closeTrigger =
        (this.#activeTriggerId != null
          ? this.context.triggerElements.getById(this.#activeTriggerId)
          : undefined) ??
        (this.mounted ? this.#activeTriggerElement : null);
      details.trigger = closeTrigger?.isConnected ? closeTrigger : undefined;
    }

    let preventUnmountOnClose = false;
    let closeSession: object | undefined;
    details.preventUnmountOnClose = () => {
      preventUnmountOnClose = true;
      if (closeSession === this.#openSession) {
        this.#preventUnmountingOnClose = true;
      }
    };

    const reason = details.reason;
    const isHover = reason === REASONS.triggerHover;
    const isFocusOpen = nextOpen && reason === REASONS.triggerFocus;
    const isDismissClose =
      !nextOpen && (reason === REASONS.triggerPress || reason === REASONS.escapeKey);
    const triggerChanged =
      details.trigger != null && details.trigger !== this.#activeTriggerElement;

    this.#options.onOpenChange(nextOpen, details);
    if (details.isCanceled) {
      return;
    }

    if (nextOpen && triggerChanged) {
      this.#cancelPendingHoverOpen();
    }

    // Apply `preventUnmountOnClose` before `flushSync` so a controlled `open = false` set
    // inside `onOpenChange` does not flush and unmount before `changeState` runs.
    if (nextOpen) {
      this.#preventUnmountingOnClose = false;
    } else if (preventUnmountOnClose) {
      this.#preventUnmountingOnClose = true;
    }

    // In Svelte 5, a controlled `open = true` set inside `onOpenChange` updates `this.open`
    // synchronously before `dispatchOpenChange` runs, so ensure `openEvent` is recorded on open.
    if (((nextOpen && !wasOpen) || (nextOpen && triggerChanged)) && details.event) {
      this.floatingRootContext.context.dataRef.current.openEvent = details.event;
    }

    // Dispatch BEFORE updating `open` so `syncOpenEvent` sees the old open state.
    this.floatingRootContext.dispatchOpenChange(nextOpen, details);

    if (nextOpen && triggerChanged && details.event) {
      this.floatingRootContext.context.dataRef.current.openEvent = details.event;
    }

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
      if (!wasOpen && nextOpen) {
        this.#openSession = {};
      }
      this.#requestedOpen = nextOpen;
      this.#lastOpenChangeReason = details.reason;

      if (isFocusOpen) {
        this.#instantType = 'focus';
      } else if (isDismissClose) {
        this.#instantType = 'dismiss';
      } else if (isHover) {
        this.#instantType = undefined;
      }

      if (nextOpen || (resolvedTriggerId !== null && triggerEl !== this.#activeTriggerElement)) {
        if (triggerEl) {
          this.#activeTriggerElement = triggerEl;
          this.floatingRootContext.setDomReferenceElement(triggerEl);
        }
        if (resolvedTriggerId !== null) {
          this.#activeTriggerId = resolvedTriggerId;
          this.#resolvedActiveTriggerId = this.context.triggerElements.getById(resolvedTriggerId)
            ? resolvedTriggerId
            : null;
          this.#payload = this.context.payloads.get(resolvedTriggerId);
          this.#options.onActiveTriggerChange?.(resolvedTriggerId);
        } else if (nextOpen && !triggerEl) {
          this.#activeTriggerId = null;
          this.#resolvedActiveTriggerId = null;
          this.#payload = undefined;
        }
      }
      this.#options.commitOpen(nextOpen);
      this.#prevEffectiveOpen = untrack(() => this.open);
    };

    if (!nextOpen) {
      closeSession = this.#openSession;
    }

    if (isHover) {
      flushSync(changeState);
    } else {
      changeState();
    }
  };

  forceUnmount(): void {
    this.#options.onForceUnmount();
  }
}

export function createNullTooltipStore<Payload = unknown>(): TooltipStore<Payload> {
  const store = new TooltipStore<Payload>({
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
  store.setOpen = () => {};
  store.cancelPendingOpen = () => {};
  store.closeForSibling = () => {};
  return store;
}
