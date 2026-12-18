import { untrack } from 'svelte';
import { FloatingRootStore } from '../../floating/FloatingRootStore.svelte.js';
import { FloatingTreeStore } from '../../floating/FloatingTreeStore.js';
import type { InteractionType } from '../../floating/types.js';
import type { TransitionStatus } from '../../internals/createTransitionStatus.svelte.js';
import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
import { REASONS } from '../../internals/reasons.js';
import { Timeout } from '../../utils/timeout.svelte.js';
import { PopupTriggerMap } from '../../utils/popups/popupTriggerMap.js';
import type { DialogRootChangeEventDetails } from '../types.js';

export interface DialogStoreOptions<Payload = unknown> {
  open: () => boolean;
  mounted: () => boolean;
  transitionStatus: () => TransitionStatus;
  modal: () => boolean | 'trap-focus';
  disablePointerDismissal: () => boolean;
  role: () => 'dialog' | 'alertdialog';
  nested: () => boolean;
  parentStore?: DialogStore<any> | null;
  floatingId: () => string;
  onOpenChange: (open: boolean, eventDetails: DialogRootChangeEventDetails) => void;
  commitOpen: (open: boolean) => void;
  onOpenChangeComplete?: (open: boolean) => void;
  onForceUnmount: () => void;
  onActiveTriggerChange?: (triggerId: string | null) => void;
  initialTriggerId?: string | null;
  _payloadType?: Payload;
}

export class DialogStore<Payload = unknown> {
  readonly context: {
    readonly triggerElements: PopupTriggerMap;
    readonly payloads: Map<string, Payload | undefined>;
    readonly onOpenChangeComplete?: ((open: boolean) => void) | undefined;
    readonly floatingTreeRoot: FloatingTreeStore;
    onNestedDialogOpen?: ((dialogCount: number, drawerCount: number) => void) | undefined;
  };

  readonly floatingRootContext: FloatingRootStore;
  outsidePressEnabled = true;

  #options: DialogStoreOptions<Payload>;
  #activeTriggerId = $state<string | null>(null);
  #activeTriggerElement = $state.raw<Element | null>(null);
  #openedWithoutTrigger = $state(false);
  #triggerCount = $state(0);
  #payload = $state.raw<Payload | undefined>(undefined);
  #openMethod = $state<InteractionType | null>(null);
  #titleElementId = $state<string | undefined>(undefined);
  #descriptionElementId = $state<string | undefined>(undefined);
  #popupElement = $state.raw<HTMLElement | null>(null);
  #viewportElement = $state.raw<HTMLElement | null>(null);
  #backdropElement = $state.raw<HTMLDivElement | null>(null);
  #internalBackdropElement = $state.raw<HTMLDivElement | null>(null);
  #nestedOpenDialogCount = $state(0);
  #nestedOpenDrawerCount = $state(0);
  #preventUnmountingOnClose = $state(false);
  #floatingInteractionProps = $state.raw<Record<string, any>>({});
  #triggerInteractionProps = $state.raw<Record<string, any>>({});
  #customPopupId = $state<string | undefined>(undefined);
  #clearInsideTreeTimeout = new Timeout();
  #openSession: object = {};
  #lastRequestedOpen = false;

  constructor(options: DialogStoreOptions<Payload>) {
    this.#options = options;
    this.#activeTriggerId = options.initialTriggerId ?? null;

    const triggerElements = new PopupTriggerMap();
    this.context = {
      triggerElements,
      payloads: new Map(),
      onOpenChangeComplete: options.onOpenChangeComplete,
      floatingTreeRoot: new FloatingTreeStore(),
      onNestedDialogOpen: (dialogCount: number, drawerCount: number) => {
        this.handleNestedDialogOpen(dialogCount, drawerCount);
      },
    };

    this.floatingRootContext = new FloatingRootStore({
      open: options.open,
      transitionStatus: options.transitionStatus,
      floatingId: () => this.floatingId,
      triggerElements,
      nested: options.nested(),
      syncOnly: true,
      onOpenChange: (nextOpen, details) => {
        this.setOpen(nextOpen, details as DialogRootChangeEventDetails);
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

  get disablePointerDismissal(): boolean {
    return this.#options.disablePointerDismissal();
  }

  get role(): 'dialog' | 'alertdialog' {
    return this.#options.role();
  }

  get nested(): boolean {
    return this.#options.nested();
  }

  markInsideTree(): void {
    const dataRef = this.floatingRootContext.context.dataRef;
    dataRef.current.insideReactTree = true;
    this.#clearInsideTreeTimeout.start(0, () => {
      dataRef.current.insideReactTree = false;
    });
    this.#options.parentStore?.markInsideTree();
  }

  markAncestorsInsideTree(): void {
    this.#options.parentStore?.markInsideTree();
  }

  get defaultPopupId(): string {
    return this.#options.floatingId();
  }

  get floatingId(): string {
    return this.#customPopupId ?? this.#options.floatingId();
  }

  setPopupId(id: string | undefined): void {
    untrack(() => {
      if (this.#customPopupId !== id) {
        this.#customPopupId = id;
      }
    });
  }

  openWithPayload(payload: Payload): void {
    this.setOpen(true, createChangeEventDetails(REASONS.imperativeAction), {
      explicitPayload: payload,
      hasExplicitPayload: true,
    });
  }

  get activeTriggerId(): string | null {
    return this.#activeTriggerId;
  }

  get activeTriggerElement(): Element | null {
    return this.#activeTriggerElement;
  }

  get openedWithoutTrigger(): boolean {
    return this.#openedWithoutTrigger;
  }

  get triggerCount(): number {
    return this.#triggerCount;
  }

  get payload(): Payload | undefined {
    return this.#payload;
  }

  get openMethod(): InteractionType | null {
    return this.#openMethod;
  }

  set openMethod(val: InteractionType | null) {
    untrack(() => {
      if (this.#openMethod !== val) {
        this.#openMethod = val;
      }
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
      this.floatingRootContext.setFloatingElement(el);
    });
  }

  get viewportElement(): HTMLElement | null {
    return this.#viewportElement;
  }

  setViewportElement(el: HTMLElement | null): void {
    untrack(() => {
      this.#viewportElement = el;
    });
  }

  get backdropElement(): HTMLDivElement | null {
    return this.#backdropElement;
  }

  setBackdropElement(el: HTMLDivElement | null): void {
    untrack(() => {
      this.#backdropElement = el;
    });
  }

  get internalBackdropElement(): HTMLDivElement | null {
    return this.#internalBackdropElement;
  }

  setInternalBackdropElement(el: HTMLDivElement | null): void {
    untrack(() => {
      this.#internalBackdropElement = el;
    });
  }

  get nestedOpenDialogCount(): number {
    return this.#nestedOpenDialogCount;
  }

  get nestedOpenDrawerCount(): number {
    return this.#nestedOpenDrawerCount;
  }

  get nestedDialogOpen(): boolean {
    return this.#nestedOpenDialogCount > 0;
  }

  get isTopmost(): boolean {
    return this.#nestedOpenDialogCount === 0;
  }

  handleNestedDialogOpen(dialogCount: number, drawerCount: number): void {
    untrack(() => {
      // Ignore nested open notifications while this dialog is closed and unmounted so stale
      // counts do not leak into the next open session.
      if (!this.open && !this.mounted) {
        return;
      }
      this.#nestedOpenDialogCount = Math.max(0, dialogCount);
      this.#nestedOpenDrawerCount = Math.max(0, drawerCount);
    });
  }

  resetNestedCounts(): void {
    untrack(() => {
      if (this.#nestedOpenDialogCount !== 0) {
        this.#nestedOpenDialogCount = 0;
      }
      if (this.#nestedOpenDrawerCount !== 0) {
        this.#nestedOpenDrawerCount = 0;
      }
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
      if (this.#floatingInteractionProps !== props) {
        this.#floatingInteractionProps = props;
      }
    });
  }

  get triggerInteractionProps(): Record<string, any> {
    return this.#triggerInteractionProps;
  }

  setTriggerInteractionProps(props: Record<string, any>): void {
    untrack(() => {
      if (this.#triggerInteractionProps !== props) {
        this.#triggerInteractionProps = props;
      }
    });
  }

  isOpenedByTrigger(id: string | undefined): boolean {
    return id !== undefined && this.open && this.#activeTriggerId === id;
  }

  getTriggerPopupId(id: string | undefined): string | undefined {
    if (this.isOpenedByTrigger(id)) {
      return this.floatingId || undefined;
    }
    if (
      id !== undefined &&
      this.open &&
      this.#activeTriggerId == null &&
      !this.#openedWithoutTrigger &&
      this.#triggerCount === 1
    ) {
      return this.floatingId || undefined;
    }
    return undefined;
  }

  registerTrigger(id: string, element: Element, payload: Payload | undefined): () => void {
    this.context.triggerElements.add(id, element);
    this.context.payloads.set(id, payload);

    untrack(() => {
      if (this.open && this.#triggerCount !== this.context.triggerElements.size) {
        this.#triggerCount = this.context.triggerElements.size;
      }

      if (this.#activeTriggerId === id) {
        this.#activeTriggerElement = element;
        this.floatingRootContext.setDomReferenceElement(element);
        if (this.open) {
          this.#payload = payload;
        }
      } else if (this.#activeTriggerId == null && this.open && !this.#openedWithoutTrigger) {
        this.#activeTriggerId = id;
        this.#activeTriggerElement = element;
        this.floatingRootContext.setDomReferenceElement(element);
        this.#payload = payload;
        this.#options.onActiveTriggerChange?.(id);
      }
    });

    return () => {
      if (this.context.triggerElements.getById(id) === element) {
        this.context.triggerElements.delete(id);
        this.context.payloads.delete(id);
      }
      untrack(() => {
        if (this.open && this.#triggerCount !== this.context.triggerElements.size) {
          this.#triggerCount = this.context.triggerElements.size;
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
    if (this.#activeTriggerId === id && this.mounted) {
      untrack(() => {
        this.#payload = payload;
      });
    }
  }

  setActiveTriggerById(id: string | null): void {
    untrack(() => {
      this.#activeTriggerId = id;
      if (id == null) {
        this.#activeTriggerElement = null;
        this.floatingRootContext.setDomReferenceElement(null);
        if (!this.#openedWithoutTrigger) {
          this.#payload = undefined;
        }
        return;
      }
      const el = this.context.triggerElements.getById(id) ?? null;
      this.#activeTriggerElement = el;
      this.floatingRootContext.setDomReferenceElement(el);
      if (this.context.payloads.has(id)) {
        this.#payload = this.context.payloads.get(id);
      }
    });
  }

  reconcileImplicitActiveTrigger(): void {
    const isOpen = this.open;
    untrack(() => {
      if (!isOpen) {
        if (this.#triggerCount !== 0) {
          this.#triggerCount = 0;
        }
        if (this.#openedWithoutTrigger) {
          this.#openedWithoutTrigger = false;
        }
        return;
      }

      const count = this.context.triggerElements.size;
      if (this.#triggerCount !== count) {
        this.#triggerCount = count;
      }

      if (this.#activeTriggerId != null) {
        const el = this.context.triggerElements.getById(this.#activeTriggerId);
        if (el) {
          if (this.#activeTriggerElement !== el) {
            this.#activeTriggerElement = el;
            this.floatingRootContext.setDomReferenceElement(el);
          }
          if (this.context.payloads.has(this.#activeTriggerId)) {
            this.#payload = this.context.payloads.get(this.#activeTriggerId);
          }
        } else if (this.#activeTriggerElement != null) {
          for (const [tid, tel] of this.context.triggerElements.entries()) {
            if (tel === this.#activeTriggerElement) {
              this.#activeTriggerId = tid;
              this.#payload = this.context.payloads.get(tid);
              break;
            }
          }
        }
        return;
      }

      if (!this.#openedWithoutTrigger && count === 1) {
        const only = this.context.triggerElements.entries().next();
        if (!only.done) {
          const [implicitId, implicitEl] = only.value;
          this.#activeTriggerId = implicitId;
          this.#activeTriggerElement = implicitEl;
          this.floatingRootContext.setDomReferenceElement(implicitEl);
          this.#payload = this.context.payloads.get(implicitId);
        }
      }
    });
  }

  notifyOpenSessionStart(): void {
    this.#openSession = {};
  }

  resetLastRequestedOpen(): void {
    this.#lastRequestedOpen = false;
  }

  clearAfterUnmount(): void {
    untrack(() => {
      this.#preventUnmountingOnClose = false;
      // A trigger press during the exit writes the pressed trigger and `lastRequestedOpen = true`,
      // but a controlled `open` prop may not have committed yet when the exit completes. Keep its
      // trigger instead of clearing it.
      if (!this.#lastRequestedOpen) {
        this.#activeTriggerId = null;
        this.#activeTriggerElement = null;
        this.floatingRootContext.setDomReferenceElement(null);
      }
    });
  }

  #getCloseTrigger(): Element | null | undefined {
    if (this.#activeTriggerId == null) {
      return undefined;
    }
    return (
      this.context.triggerElements.getById(this.#activeTriggerId) ??
      (this.mounted ? this.#activeTriggerElement : null)
    );
  }

  setOpen = (
    nextOpen: boolean,
    eventDetails: Omit<DialogRootChangeEventDetails, 'preventUnmountOnClose'> & {
      preventUnmountOnClose?: () => void;
    },
    internalOptions?: {
      explicitPayload?: Payload | undefined;
      hasExplicitPayload?: boolean;
    },
  ): void => {
    const wasOpen = this.open;

    // Drop a close request when the popup is already closed (both the live open state and any
    // pending open request that a controlled parent hasn't caught up with yet).
    if (!nextOpen && !this.#lastRequestedOpen && !wasOpen) {
      return;
    }

    if (!nextOpen && eventDetails.trigger == null) {
      const closeTrigger = this.#getCloseTrigger();
      // A trigger that has left the document, such as one whose unmount closes the popup, isn't
      // reported.
      eventDetails.trigger = closeTrigger?.isConnected ? closeTrigger : undefined;
    }

    let preventUnmountOnClose = false;
    // The open session this close committed in. Unset until the close commits, and never set for
    // an open or a canceled close.
    let closeSession: object | undefined;
    (eventDetails as DialogRootChangeEventDetails).preventUnmountOnClose = () => {
      preventUnmountOnClose = true;
      // A call made once the close is committed, such as after an `await` in `onOpenChange`, still
      // applies until the popup opens again, even if more closes commit in the meantime.
      if (closeSession === this.#openSession) {
        this.setPreventUnmountingOnClose(true);
      }
    };

    const details = eventDetails as DialogRootChangeEventDetails;
    this.#options.onOpenChange(nextOpen, details);
    if (details.isCanceled) {
      return;
    }

    this.floatingRootContext.dispatchOpenChange(nextOpen, details);

    const triggerEl = details.trigger;
    let resolvedTriggerId: string | null = triggerEl?.id || null;
    if (triggerEl) {
      for (const [id, el] of this.context.triggerElements.entries()) {
        if (el === triggerEl) {
          resolvedTriggerId = id;
          break;
        }
      }
    }

    this.#lastRequestedOpen = nextOpen;

    if (nextOpen) {
      this.#preventUnmountingOnClose = false;
      this.#openedWithoutTrigger = triggerEl == null;

      if (internalOptions?.hasExplicitPayload) {
        this.#activeTriggerId = null;
        this.#activeTriggerElement = null;
        this.floatingRootContext.setDomReferenceElement(null);
        this.#payload = internalOptions.explicitPayload;
        this.#options.onActiveTriggerChange?.(null);
      } else if (triggerEl) {
        this.#activeTriggerElement = triggerEl;
        this.floatingRootContext.setDomReferenceElement(triggerEl);
        this.#activeTriggerId = resolvedTriggerId;
        if (resolvedTriggerId !== null && this.context.payloads.has(resolvedTriggerId)) {
          this.#payload = this.context.payloads.get(resolvedTriggerId);
        }
        this.#options.onActiveTriggerChange?.(resolvedTriggerId);
      } else {
        this.#activeTriggerId = null;
        this.#activeTriggerElement = null;
        this.floatingRootContext.setDomReferenceElement(null);
        this.#payload = undefined;
        this.#options.onActiveTriggerChange?.(null);
      }
    } else {
      closeSession = this.#openSession;
      // A request to stay mounted lasts until the popup opens again, so a later close can't drop it.
      if (preventUnmountOnClose) {
        this.#preventUnmountingOnClose = true;
      }
      if (resolvedTriggerId && triggerEl && triggerEl !== this.#activeTriggerElement) {
        this.#activeTriggerId = resolvedTriggerId;
        this.#activeTriggerElement = triggerEl;
        this.floatingRootContext.setDomReferenceElement(triggerEl);
        this.#options.onActiveTriggerChange?.(resolvedTriggerId);
      }
    }

    this.#options.commitOpen(nextOpen);

    if (!wasOpen && this.open) {
      this.#openSession = {};
    }
  };

  forceUnmount(): void {
    this.#options.onForceUnmount();
  }
}

export function createNullDialogStore<Payload = unknown>(): DialogStore<Payload> {
  return new DialogStore<Payload>({
    open: () => false,
    mounted: () => false,
    transitionStatus: () => undefined,
    modal: () => true,
    disablePointerDismissal: () => false,
    role: () => 'dialog',
    nested: () => false,
    floatingId: () => '',
    onOpenChange: () => {},
    commitOpen: () => {},
    onForceUnmount: () => {},
  });
}
