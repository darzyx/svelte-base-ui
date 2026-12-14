import { untrack } from 'svelte';
import { FloatingRootStore } from '../../floating/FloatingRootStore.svelte.js';
import { FloatingTreeStore } from '../../floating/FloatingTreeStore.js';
import type { InteractionType } from '../../floating/types.js';
import type { TransitionStatus } from '../../internals/createTransitionStatus.svelte.js';
import { REASONS } from '../../internals/reasons.js';
import { PopupTriggerMap } from '../../utils/popups/popupTriggerMap.js';
import { attachPreventUnmountOnClose } from '../../utils/popups/popupOpenState.js';
import type { DialogRootChangeEventDetails } from '../types.js';

export interface DialogStoreOptions<Payload = unknown> {
  open: () => boolean;
  mounted: () => boolean;
  transitionStatus: () => TransitionStatus;
  modal: () => boolean | 'trap-focus';
  disablePointerDismissal: () => boolean;
  role: () => 'dialog' | 'alertdialog';
  nested: () => boolean;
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
  };

  readonly floatingRootContext: FloatingRootStore;

  #options: DialogStoreOptions<Payload>;
  #activeTriggerId = $state<string | null>(null);
  #activeTriggerElement = $state.raw<Element | null>(null);
  #payload = $state.raw<Payload | undefined>(undefined);
  #openMethod = $state<InteractionType | null>(null);
  #titleElementId = $state<string | undefined>(undefined);
  #descriptionElementId = $state<string | undefined>(undefined);
  #popupElement = $state.raw<HTMLElement | null>(null);
  #nestedOpenDialogCount = $state(0);
  #preventUnmountingOnClose = $state(false);
  #floatingInteractionProps = $state.raw<Record<string, any>>({});
  #customPopupId = $state<string | undefined>(undefined);

  constructor(options: DialogStoreOptions<Payload>) {
    this.#options = options;
    this.#activeTriggerId = options.initialTriggerId ?? null;

    const triggerElements = new PopupTriggerMap();
    this.context = {
      triggerElements,
      payloads: new Map(),
      onOpenChangeComplete: options.onOpenChangeComplete,
      floatingTreeRoot: new FloatingTreeStore(),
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

  get floatingId(): string {
    return this.#customPopupId ?? this.#options.floatingId();
  }

  setPopupId(id: string | undefined): void {
    untrack(() => {
      this.#customPopupId = id;
    });
  }

  setPayload(payload: Payload | undefined): void {
    untrack(() => {
      this.#activeTriggerId = null;
      this.#activeTriggerElement = null;
      this.#payload = payload;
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

  get openMethod(): InteractionType | null {
    return this.#openMethod;
  }

  set openMethod(val: InteractionType | null) {
    untrack(() => {
      this.#openMethod = val;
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

  get nestedOpenDialogCount(): number {
    return this.#nestedOpenDialogCount;
  }

  get nestedDialogOpen(): boolean {
    return this.#nestedOpenDialogCount > 0;
  }

  incrementNestedOpenCount(delta: number): void {
    untrack(() => {
      this.#nestedOpenDialogCount = Math.max(0, this.#nestedOpenDialogCount + delta);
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
    eventDetails: Omit<DialogRootChangeEventDetails, 'preventUnmountOnClose'> & {
      preventUnmountOnClose?: () => void;
    },
  ): void => {
    const shouldPreventUnmountOnClose = attachPreventUnmountOnClose(eventDetails);

    if (
      !nextOpen &&
      eventDetails.reason === REASONS.closePress &&
      eventDetails.trigger == null &&
      this.#activeTriggerId != null
    ) {
      eventDetails.trigger =
        this.context.triggerElements.getById(this.#activeTriggerId) ??
        this.#activeTriggerElement ??
        undefined;
    }

    const details = eventDetails as DialogRootChangeEventDetails;
    this.#options.onOpenChange(nextOpen, details);
    if (details.isCanceled) {
      return;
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

    if (nextOpen) {
      this.#preventUnmountingOnClose = false;
    } else if (shouldPreventUnmountOnClose()) {
      this.#preventUnmountingOnClose = true;
    }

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
