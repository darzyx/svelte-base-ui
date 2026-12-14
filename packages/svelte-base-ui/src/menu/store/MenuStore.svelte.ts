import { flushSync, untrack } from 'svelte';
import type { Middleware } from '@floating-ui/dom';
import { Timeout } from '../../utils/timeout.svelte.js';
import { FloatingRootStore } from '../../floating/FloatingRootStore.svelte.js';
import type { InteractionType } from '../../floating/types.js';
import { FloatingTreeStore } from '../../floating/FloatingTreeStore.js';
import type { TransitionStatus } from '../../internals/createTransitionStatus.svelte.js';
import { REASONS } from '../../internals/reasons.js';
import type { Orientation } from '../../types/index.js';
import { HighlightTracker } from '../../utils/highlightTracker.svelte.js';
import { PopupTriggerMap } from '../../utils/popups/popupTriggerMap.js';
import {
  attachPreventUnmountOnClose,
  PATIENT_CLICK_THRESHOLD,
} from '../../utils/popups/popupOpenState.js';
import type {
  MenuInstantType,
  MenuRootChangeEventDetails,
  MenuRootChangeEventReason,
} from '../types.js';

export interface MenuItemEntry {
  element: HTMLElement;
  getLabel: () => string;
  isDisabled: () => boolean;
  isSubmenuTrigger?: boolean;
  openSubmenu?: () => void;
}

export interface MenuStoreOptions<Payload = unknown> {
  open: () => boolean;
  mounted: () => boolean;
  transitionStatus: () => TransitionStatus;
  modal: () => boolean;
  disabled: () => boolean;
  orientation: () => Orientation;
  loopFocus: () => boolean;
  highlightItemOnHover: () => boolean;
  closeParentOnEsc: () => boolean;
  nested: () => boolean;
  isContextMenu?: () => boolean;
  floatingId: () => string;
  rootId?: () => string;
  allowMouseUpTriggerRef?: { current: boolean };
  onOpenChange: (open: boolean, eventDetails: MenuRootChangeEventDetails) => void;
  commitOpen: (open: boolean) => void;
  onOpenChangeComplete?: (open: boolean) => void;
  onForceUnmount: () => void;
  onActiveTriggerChange?: (triggerId: string | null) => void;
  initialTriggerId?: string | null;
  _payloadType?: Payload;
}

export class MenuStore<Payload = unknown> {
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

  #options: MenuStoreOptions<Payload>;
  #activeTriggerId = $state<string | null>(null);
  #activeTriggerElement = $state.raw<Element | null>(null);
  #payload = $state.raw<Payload | undefined>(undefined);
  #openChangeReason = $state<MenuRootChangeEventReason | null>(null);
  #openMethod = $state<InteractionType | null>(null);
  #instantType = $state<MenuInstantType>(undefined);
  #popupElement = $state.raw<HTMLElement | null>(null);
  #positionerElement = $state.raw<HTMLElement | null>(null);
  #adaptiveOrigin = $state.raw<Middleware | undefined>(undefined);
  #openOnHover = $state(false);
  #closeDelay = $state(0);
  #preventUnmountingOnClose = $state(false);
  #floatingInteractionProps = $state.raw<Record<string, any>>({});
  #triggerInteractionProps = $state.raw<Record<string, any>>({});

  // O(1) per-element highlight state via HighlightTracker
  #items: MenuItemEntry[] = [];
  #itemsDirty = false;
  #highlight = new HighlightTracker();
  readonly allowMouseUpTriggerRef: { current: boolean };

  constructor(options: MenuStoreOptions<Payload>) {
    this.#options = options;
    this.#activeTriggerId = options.initialTriggerId ?? null;
    this.allowMouseUpTriggerRef = options.allowMouseUpTriggerRef ?? { current: false };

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
        this.setOpen(nextOpen, details as MenuRootChangeEventDetails);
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

  get modal(): boolean {
    return this.#options.modal();
  }

  get disabled(): boolean {
    return this.#options.disabled();
  }

  get orientation(): Orientation {
    return this.#options.orientation();
  }

  get loopFocus(): boolean {
    return this.#options.loopFocus();
  }

  get highlightItemOnHover(): boolean {
    return this.#options.highlightItemOnHover();
  }

  get closeParentOnEsc(): boolean {
    return this.#options.closeParentOnEsc();
  }

  get nested(): boolean {
    return this.#options.nested();
  }

  get isContextMenu(): boolean {
    return this.#options.isContextMenu?.() ?? false;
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

  get rootId(): string {
    return this.#options.rootId ? this.#options.rootId() : this.#options.floatingId();
  }

  get allowMouseUpTrigger(): boolean {
    return this.allowMouseUpTriggerRef.current;
  }

  set allowMouseUpTrigger(val: boolean) {
    this.allowMouseUpTriggerRef.current = val;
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

  get openChangeReason(): MenuRootChangeEventReason | null {
    return this.#openChangeReason;
  }

  get openMethod(): InteractionType | null {
    return this.#openMethod;
  }

  set openMethod(val: InteractionType | null) {
    untrack(() => {
      this.#openMethod = val;
    });
  }

  get rawInstantType(): MenuInstantType {
    return this.#instantType;
  }

  get instantType(): MenuInstantType {
    return this.#instantType === 'trigger-change' && !this.open ? undefined : this.#instantType;
  }

  setInstantType(val: MenuInstantType): void {
    untrack(() => {
      this.#instantType = val;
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

  get highlightedElement(): HTMLElement | null {
    return this.#highlight.current;
  }

  isHighlighted(el: HTMLElement | null): boolean {
    return this.#highlight.isHighlighted(el);
  }

  setHighlightedElement(el: HTMLElement | null, focus = false): void {
    this.#highlight.set(el);
    if (focus && el) {
      el.focus({ preventScroll: false });
    }
  }

  #ensureSorted(): void {
    if (!this.#itemsDirty) return;
    this.#itemsDirty = false;
    this.#items.sort((a, b) => {
      if (a.element === b.element) return 0;
      const pos = a.element.compareDocumentPosition(b.element);
      if (pos & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
      if (pos & Node.DOCUMENT_POSITION_PRECEDING) return 1;
      return 0;
    });
  }

  registerItem(entry: MenuItemEntry): () => void {
    this.#items.push(entry);
    this.#itemsDirty = true;

    return () => {
      const idx = this.#items.indexOf(entry);
      if (idx !== -1) this.#items.splice(idx, 1);
      if (this.#highlight.current === entry.element) {
        this.#highlight.set(null);
      }
    };
  }

  getEnabledItems(): MenuItemEntry[] {
    this.#ensureSorted();
    return this.#items.filter((item) => !item.isDisabled() && item.element.isConnected);
  }

  getItemLabels(): Array<string | null> {
    this.#ensureSorted();
    return this.#items.map((item) => (item.isDisabled() ? null : item.getLabel()));
  }

  getActiveIndex(): number | null {
    const current = this.#highlight.current;
    if (!current) return null;
    this.#ensureSorted();
    const idx = this.#items.findIndex((i) => i.element === current);
    return idx === -1 ? null : idx;
  }

  highlightIndex(index: number, focus = true): void {
    this.#ensureSorted();
    const entry = this.#items[index];
    if (entry && !entry.isDisabled()) {
      this.setHighlightedElement(entry.element, focus);
    }
  }

  #openHighlightTarget: 'first' | 'last' | null = null;

  setOpenHighlightTarget(target: 'first' | 'last' | null): void {
    this.#openHighlightTarget = target;
  }

  consumeOpenHighlightTarget(): 'first' | 'last' | null {
    const target = this.#openHighlightTarget;
    this.#openHighlightTarget = null;
    return target;
  }

  moveHighlight(delta: 1 | -1 | 'first' | 'last', focus = true): void {
    const enabled = this.getEnabledItems();
    if (enabled.length === 0) return;

    if (delta === 'first') {
      this.setHighlightedElement(enabled[0]!.element, focus);
      return;
    }
    if (delta === 'last') {
      this.setHighlightedElement(enabled[enabled.length - 1]!.element, focus);
      return;
    }

    const current = this.#highlight.current;
    const currentIdx = current
      ? enabled.findIndex((i) => i.element === current)
      : -1;

    let nextIdx: number;
    if (currentIdx === -1) {
      nextIdx = delta > 0 ? 0 : enabled.length - 1;
    } else {
      nextIdx = currentIdx + delta;
      if (this.loopFocus) {
        nextIdx = (nextIdx + enabled.length) % enabled.length;
      } else {
        nextIdx = Math.max(0, Math.min(enabled.length - 1, nextIdx));
      }
    }

    this.setHighlightedElement(enabled[nextIdx]!.element, focus);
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
    this.#highlight.set(null);
    if (!this.nested) {
      this.allowMouseUpTrigger = false;
    }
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
    eventDetails: Omit<MenuRootChangeEventDetails, 'preventUnmountOnClose'> & {
      preventUnmountOnClose?: () => void;
    },
  ): void => {
    if (nextOpen && this.disabled) {
      return;
    }

    const shouldPreventUnmountOnClose = attachPreventUnmountOnClose(eventDetails);
    const details = eventDetails as MenuRootChangeEventDetails;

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

    const changeState = () => {
      if (nextOpen) {
        this.#preventUnmountingOnClose = false;
      } else if (shouldPreventUnmountOnClose()) {
        this.#preventUnmountingOnClose = true;
      }
      this.#openChangeReason = details.reason;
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
      this.context.stickIfOpen = true;
      this.context.stickIfOpenTimeout.start(PATIENT_CLICK_THRESHOLD, () => {
        this.context.stickIfOpen = false;
      });
      flushSync(changeState);
    } else {
      changeState();
    }

    if (!nextOpen && (details.reason === REASONS.escapeKey || details.reason === REASONS.itemPress)) {
      this.#instantType = 'dismiss';
    } else {
      this.#instantType = undefined;
    }
  };

  forceUnmount(): void {
    this.#options.onForceUnmount();
  }
}

export function createNullMenuStore<Payload = unknown>(): MenuStore<Payload> {
  return new MenuStore<Payload>({
    open: () => false,
    mounted: () => false,
    transitionStatus: () => undefined,
    modal: () => true,
    disabled: () => false,
    orientation: () => 'vertical',
    loopFocus: () => true,
    highlightItemOnHover: () => true,
    closeParentOnEsc: () => false,
    nested: () => false,
    floatingId: () => '',
    onOpenChange: () => {},
    commitOpen: () => {},
    onForceUnmount: () => {},
  });
}
