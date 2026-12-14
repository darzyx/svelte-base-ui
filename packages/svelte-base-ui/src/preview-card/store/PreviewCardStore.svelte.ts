import { flushSync, untrack } from 'svelte';
import type { Middleware } from '@floating-ui/dom';
import { FloatingRootStore } from '../../floating/FloatingRootStore.svelte.js';
import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
import type { TransitionStatus } from '../../internals/createTransitionStatus.svelte.js';
import { REASONS } from '../../internals/reasons.js';
import { PopupTriggerMap } from '../../utils/popups/popupTriggerMap.js';
import { attachPreventUnmountOnClose } from '../../utils/popups/popupOpenState.js';
import { updateInlineRectCoords, type InlineRectCoords } from '../utils/inlineRect.js';
import type { PreviewCardRootChangeEventDetails } from '../types.js';

const CLOSE_DELAY = 300;

export interface PreviewCardStoreOptions<Payload = unknown> {
  open: () => boolean;
  mounted: () => boolean;
  transitionStatus: () => TransitionStatus;
  floatingId: () => string;
  nested?: boolean;
  onOpenChange: (open: boolean, eventDetails: PreviewCardRootChangeEventDetails) => void;
  commitOpen: (open: boolean) => void;
  onOpenChangeComplete?: (open: boolean) => void;
  onForceUnmount: () => void;
  onActiveTriggerChange?: (triggerId: string | null) => void;
  initialTriggerId?: string | null;
  _payloadType?: Payload;
}

export class PreviewCardStore<Payload = unknown> {
  readonly context: {
    readonly triggerElements: PopupTriggerMap;
    readonly payloads: Map<string, Payload | undefined>;
    readonly onOpenChangeComplete?: ((open: boolean) => void) | undefined;
    readonly inlineRectCoordsRef: { current: InlineRectCoords | undefined };
  };

  readonly floatingRootContext: FloatingRootStore;

  #options: PreviewCardStoreOptions<Payload>;
  #activeTriggerId = $state<string | null>(null);
  #activeTriggerElement = $state.raw<Element | null>(null);
  #resolvedActiveTriggerId: string | null = null;
  #payload = $state.raw<Payload | undefined>(undefined);
  #instantType = $state<'dismiss' | 'focus' | undefined>(undefined);
  #closeDelay = $state(CLOSE_DELAY);
  #popupElement = $state.raw<HTMLElement | null>(null);
  #positionerElement = $state.raw<HTMLElement | null>(null);
  #adaptiveOrigin = $state.raw<Middleware | undefined>(undefined);
  #preventUnmountingOnClose = $state(false);
  #triggerInteractionProps = $state.raw<Record<string, any>>({});
  #floatingInteractionProps = $state.raw<Record<string, any>>({});

  constructor(options: PreviewCardStoreOptions<Payload>) {
    this.#options = options;
    this.#activeTriggerId = options.initialTriggerId ?? null;

    const triggerElements = new PopupTriggerMap();
    this.context = {
      triggerElements,
      payloads: new Map(),
      onOpenChangeComplete: options.onOpenChangeComplete,
      inlineRectCoordsRef: { current: undefined },
    };

    this.floatingRootContext = new FloatingRootStore({
      open: options.open,
      transitionStatus: options.transitionStatus,
      floatingId: () => this.floatingId,
      triggerElements,
      nested: options.nested ?? false,
      syncOnly: true,
      onOpenChange: (nextOpen, details) => {
        this.setOpen(nextOpen, details as PreviewCardRootChangeEventDetails);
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

  get instantType(): 'dismiss' | 'focus' | undefined {
    return this.#instantType;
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

  clearAfterUnmount(): void {
    untrack(() => {
      this.context.inlineRectCoordsRef.current = undefined;
      this.#preventUnmountingOnClose = false;
      this.#activeTriggerId = null;
      this.#resolvedActiveTriggerId = null;
      if (this.context.triggerElements.size === 1) {
        const only = this.context.triggerElements.entries().next();
        if (!only.done) {
          this.#activeTriggerElement = only.value[1];
          this.floatingRootContext.setDomReferenceElement(only.value[1]);
        }
      } else {
        this.#activeTriggerElement = null;
      }
    });
  }

  setOpen = (
    nextOpen: boolean,
    eventDetails: Omit<PreviewCardRootChangeEventDetails, 'preventUnmountOnClose'> & {
      preventUnmountOnClose?: () => void;
    },
  ): void => {
    const reason = eventDetails.reason;
    const isHover = reason === REASONS.triggerHover;
    const isFocusOpen = nextOpen && reason === REASONS.triggerFocus;
    const isDismissClose =
      !nextOpen && (reason === REASONS.triggerPress || reason === REASONS.escapeKey);

    const wasOpen = this.open;
    const shouldPreventUnmountOnClose = attachPreventUnmountOnClose(eventDetails);
    const details = eventDetails as PreviewCardRootChangeEventDetails;

    this.#options.onOpenChange(nextOpen, details);
    if (details.isCanceled) {
      return;
    }

    // Apply `preventUnmountOnClose` before `flushSync` so a controlled `open = false` set
    // inside `onOpenChange` does not flush and unmount before `changeState` runs.
    if (nextOpen) {
      this.#preventUnmountingOnClose = false;
    } else if (shouldPreventUnmountOnClose()) {
      this.#preventUnmountingOnClose = true;
    }

    const { inlineRectCoordsRef } = this.context;
    const event = details.event;
    if (isFocusOpen) {
      inlineRectCoordsRef.current = undefined;
    } else if (
      nextOpen &&
      (!wasOpen || this.#activeTriggerElement !== details.trigger) &&
      isHover &&
      details.trigger &&
      event &&
      'clientX' in event &&
      'clientY' in event &&
      inlineRectCoordsRef.current?.element !== details.trigger
    ) {
      updateInlineRectCoords(
        inlineRectCoordsRef,
        details.trigger,
        (event as MouseEvent).clientX,
        (event as MouseEvent).clientY,
      );
    }

    // In Svelte 5, a controlled `open = true` set inside `onOpenChange` updates `this.open`
    // synchronously before `dispatchOpenChange` runs, so ensure `openEvent` is recorded on open.
    if (nextOpen && !wasOpen && details.event) {
      this.floatingRootContext.context.dataRef.current.openEvent = details.event;
    }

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
      if (isFocusOpen) {
        this.#instantType = 'focus';
      } else if (isDismissClose) {
        this.#instantType = 'dismiss';
      } else if (isHover) {
        this.#instantType = undefined;
      }

      if (triggerEl || nextOpen) {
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
        }
      }
      this.#options.commitOpen(nextOpen);
    };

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

export function createNullPreviewCardStore<Payload = unknown>(): PreviewCardStore<Payload> {
  const store = new PreviewCardStore<Payload>({
    open: () => false,
    mounted: () => false,
    transitionStatus: () => undefined,
    floatingId: () => '',
    onOpenChange: () => {},
    commitOpen: () => {},
    onForceUnmount: () => {},
  });
  store.setOpen = () => {};
  return store;
}
