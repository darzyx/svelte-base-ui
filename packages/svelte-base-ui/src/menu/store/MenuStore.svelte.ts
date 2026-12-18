import { flushSync, untrack } from 'svelte';
import type { Middleware } from '@floating-ui/dom';
import { Timeout } from '../../utils/timeout.svelte.js';
import { FloatingRootStore } from '../../floating/FloatingRootStore.svelte.js';
import type { InteractionType } from '../../floating/types.js';
import { FloatingTreeStore } from '../../floating/FloatingTreeStore.js';
import { contains } from '../../floating/utils/element.js';
import type { TransitionStatus } from '../../internals/createTransitionStatus.svelte.js';
import { REASONS } from '../../internals/reasons.js';
import {
  createChangeEventDetails,
  createGenericEventDetails,
} from '../../internals/createBaseUIEventDetails.js';
import type { Orientation } from '../../types/index.js';
import type { MenubarContextValue } from '../../menubar/MenubarContext.svelte.js';
import { HighlightTracker } from '../../utils/highlightTracker.svelte.js';
import { platform } from '../../utils/platform/index.js';
import { PopupTriggerMap } from '../../utils/popups/popupTriggerMap.js';
import {
  attachPreventUnmountOnClose,
  getPressPopupInstantType,
  PATIENT_CLICK_THRESHOLD,
} from '../../utils/popups/popupOpenState.js';
import { isKeyboardOpen } from '../../utils/isKeyboardOpen.js';
import type {
  MenuInstantType,
  MenuRootChangeEventDetails,
  MenuRootChangeEventReason,
  MenuRootHighlightEventDetails,
  MenuRootHighlightEventReason,
} from '../types.js';

export interface MenuItemEntry {
  element: HTMLElement;
  getLabel: () => string;
  isDisabled: () => boolean;
  isNativelyDisabled?: () => boolean;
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
  parentMenu?: MenuStore<any> | null;
  initialMenubar?: MenubarContextValue | null;
  isContextMenu?: () => boolean;
  floatingId: () => string;
  rootId?: () => string;
  allowMouseUpTriggerRef?: { current: boolean };
  onOpenChange: (open: boolean, eventDetails: MenuRootChangeEventDetails) => void;
  commitOpen: (open: boolean) => void;
  onOpenChangeComplete?: (open: boolean) => void;
  onItemHighlighted?: (
    highlightedItem: HTMLElement | undefined,
    eventDetails: MenuRootHighlightEventDetails,
  ) => void;
  onForceUnmount: () => void;
  onActiveTriggerChange?: (triggerId: string | null) => void;
  initialTriggerId?: string | null;
  initialInstantType?: MenuInstantType;
  virtualFocus?: () => boolean;
  allowEscape?: () => boolean;
  resetOnPointerLeave?: () => boolean;
  floatingTreeRoot?: FloatingTreeStore;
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
  #openEvent: Event | null = null;
  #openMethod = $state<InteractionType | null>(null);
  #menubar = $state.raw<MenubarContextValue | null>(null);
  #allowTouchToClose = true;
  #allowTouchToCloseTimeout = new Timeout();
  #siblingCloseTimeout = new Timeout();
  #siblingClosePending = false;
  #instantType = $state<MenuInstantType>(undefined);
  #keyboardOpen = $state(false);
  #virtualFocusElement = $state.raw<HTMLElement | null>(null);
  #inputFocused = $state(false);
  #popupElement = $state.raw<HTMLElement | null>(null);
  #positionerElement = $state.raw<HTMLElement | null>(null);
  #listElement = $state.raw<HTMLElement | null>(null);
  #listId = $state<string | undefined>(undefined);
  #itemsVersion = $state(0);
  #adaptiveOrigin = $state.raw<Middleware | undefined>(undefined);
  #openOnHover = $state(false);
  #closeDelay = $state(0);
  #allowMouseEnter = false;
  #preventUnmountingOnClose = $state(false);
  #requestedOpen = false;
  #floatingInteractionProps = $state.raw<Record<string, any>>({});
  #triggerInteractionProps = $state.raw<Record<string, any>>({});
  #submenus = new Set<MenuStore<any>>();
  #lastReportedHighlightedItem: HTMLElement | undefined = undefined;

  // O(1) per-element highlight state via HighlightTracker
  #items: MenuItemEntry[] = [];
  #itemsDirty = false;
  #highlight = new HighlightTracker();
  #highlightedElement = $state.raw<HTMLElement | null>(null);
  #isTyping = false;
  pointerModality = false;
  virtualPress = false;
  nestedFocusElement: Element | null = null;
  readonly allowMouseUpTriggerRef: { current: boolean };

  constructor(options: MenuStoreOptions<Payload>) {
    this.#options = options;
    this.#activeTriggerId = options.initialTriggerId ?? null;
    this.#menubar = options.initialMenubar ?? null;
    this.#instantType = options.initialInstantType;
    this.allowMouseUpTriggerRef = options.allowMouseUpTriggerRef ?? { current: false };

    const triggerElements = new PopupTriggerMap();
    this.context = {
      triggerElements,
      payloads: new Map(),
      onOpenChangeComplete: options.onOpenChangeComplete,
      floatingTreeRoot: options.floatingTreeRoot ?? new FloatingTreeStore(),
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
    return this.#options.modal() && (this.#menubar ? this.#menubar.modal : true);
  }

  get disabled(): boolean {
    return this.#options.disabled() || (this.#menubar?.disabled ?? false);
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

  get parentMenu(): MenuStore<any> | null {
    return this.#options.parentMenu ?? null;
  }

  get rootStore(): MenuStore<any> {
    let curr = this.parentMenu;
    if (!curr) {
      return this;
    }
    while (curr.parentMenu) {
      curr = curr.parentMenu;
    }
    return curr;
  }

  get menubar(): MenubarContextValue | null {
    return this.#menubar;
  }

  get rootMenubar(): MenubarContextValue | null {
    return this.rootStore.menubar;
  }

  setMenubar(menubar: MenubarContextValue | null): void {
    untrack(() => {
      this.#menubar = menubar;
    });
  }

  dispose(): void {
    this.context.stickIfOpenTimeout.clear();
    this.#allowTouchToCloseTimeout.clear();
    this.#siblingCloseTimeout.clear();
    this.#siblingClosePending = false;
  }

  scheduleCloseFromSibling(reason: MenuRootChangeEventReason, event?: Event): void {
    if (this.#siblingClosePending || !this.open) return;
    this.#siblingClosePending = true;
    this.#siblingCloseTimeout.start(this.#closeDelay, () => {
      this.#siblingClosePending = false;
      if (this.open) {
        this.setOpen(false, createChangeEventDetails(reason, event as any));
      }
    });
  }

  cancelSiblingClose(): void {
    this.#siblingClosePending = false;
    this.#siblingCloseTimeout.clear();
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

  get openEvent(): Event | null {
    return this.#openEvent;
  }

  set openEvent(val: Event | null) {
    this.#openEvent = val;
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

  get keyboardOpen(): boolean {
    return this.#keyboardOpen;
  }

  set keyboardOpen(val: boolean) {
    untrack(() => {
      this.#keyboardOpen = val;
    });
  }

  get virtualFocus(): boolean {
    return this.#options.virtualFocus?.() ?? false;
  }

  get allowEscape(): boolean {
    return this.#options.allowEscape?.() ?? false;
  }

  get resetOnPointerLeave(): boolean {
    return this.#options.resetOnPointerLeave?.() ?? true;
  }

  get virtualFocusElement(): HTMLElement | null {
    return this.#virtualFocusElement;
  }

  setVirtualFocusElement(el: HTMLElement | null): void {
    untrack(() => {
      this.#virtualFocusElement = el;
    });
  }

  get inputFocused(): boolean {
    return this.#inputFocused;
  }

  setInputFocused(focused: boolean): void {
    untrack(() => {
      this.#inputFocused = focused;
    });
  }

  get highlightedItemId(): string | undefined {
    const el = this.#highlightedElement;
    return el?.id || undefined;
  }

  getWebkitAriaSelected(highlighted: boolean): true | undefined {
    return platform.engine.webkit && this.#inputFocused && highlighted ? true : undefined;
  }

  get listElement(): HTMLElement | null {
    return this.#listElement;
  }

  setListElement(el: HTMLElement | null): void {
    untrack(() => {
      this.#listElement = el;
    });
  }

  get listId(): string | undefined {
    return this.#listId;
  }

  setListId(id: string | undefined): void {
    untrack(() => {
      this.#listId = id;
    });
  }

  get itemsVersion(): number {
    return this.#itemsVersion;
  }

  registerSubmenu(submenu: MenuStore<any>): () => void {
    this.#submenus.add(submenu);
    return () => {
      this.#submenus.delete(submenu);
    };
  }

  get hasOpenSubmenu(): boolean {
    for (const sub of this.#submenus) {
      if (sub.open) return true;
    }
    return false;
  }

  getOpenSubmenuShadowHosts(): Element[] {
    const hosts: Element[] = [];
    for (const sub of this.#submenus) {
      if (!sub.open || !sub.positionerElement) continue;
      const root = sub.positionerElement.getRootNode();
      if (
        typeof ShadowRoot !== 'undefined' &&
        root instanceof ShadowRoot &&
        contains(sub.positionerElement, root.activeElement)
      ) {
        hosts.push(root.host);
      }
    }
    return hosts;
  }

  notifySubmenuOpen(openedSubmenu: MenuStore<any>): void {
    for (const sub of this.#submenus) {
      if (sub !== openedSubmenu && sub.open) {
        sub.setOpen(false, createChangeEventDetails(REASONS.siblingOpen));
      }
    }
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

  get allowMouseEnter(): boolean {
    return this.#allowMouseEnter;
  }

  set allowMouseEnter(val: boolean) {
    this.#allowMouseEnter = val;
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

  get isTyping(): boolean {
    return this.#isTyping;
  }

  set isTyping(val: boolean) {
    this.#isTyping = val;
  }

  get highlightedElement(): HTMLElement | null {
    return this.#highlightedElement;
  }

  isHighlighted(el: HTMLElement | null): boolean {
    return this.#highlight.isHighlighted(el);
  }

  setHighlightedElement(
    el: HTMLElement | null,
    focus = false,
    scroll = focus,
    reason: MenuRootHighlightEventReason = REASONS.none,
    event?: Event,
  ): void {
    if (reason === REASONS.pointer && el != null) {
      this.pointerModality = true;
    } else if (reason !== REASONS.pointer) {
      this.pointerModality = false;
    }
    this.#highlight.set(el);
    untrack(() => {
      this.#highlightedElement = el;
    });
    const nextReported = el ?? undefined;
    if (nextReported !== this.#lastReportedHighlightedItem) {
      this.#lastReportedHighlightedItem = nextReported;
      if (this.#options.onItemHighlighted) {
        const entry = el ? this.#items.find((i) => i.element === el) : undefined;
        const label = entry ? entry.getLabel() : undefined;
        this.#options.onItemHighlighted(
          nextReported,
          createGenericEventDetails(reason, event as any, {
            label,
          }) as MenuRootHighlightEventDetails,
        );
      }
    }
    if (el && (reason === REASONS.pointer || reason === REASONS.keyboard)) {
      for (const sub of this.#submenus) {
        if (!sub.open) continue;
        if (sub.activeTriggerElement === el) {
          sub.cancelSiblingClose();
        } else if (reason === REASONS.pointer && sub.openOnHover && sub.closeDelay > 0) {
          sub.scheduleCloseFromSibling(REASONS.triggerHover, event);
        } else {
          sub.cancelSiblingClose();
          sub.setOpen(false, createChangeEventDetails(REASONS.siblingOpen, event as any));
        }
      }
    }
    if (this.virtualFocus) {
      if (scroll && el) {
        el.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
      }
    } else if (focus && el) {
      el.focus({ preventScroll: true });
      if (scroll) {
        el.scrollIntoView?.({ block: 'nearest' });
      }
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
    untrack(() => {
      this.#itemsVersion += 1;
    });

    return () => {
      const idx = this.#items.indexOf(entry);
      if (idx !== -1) this.#items.splice(idx, 1);
      if (!this.virtualFocus && this.#highlight.current === entry.element) {
        this.#highlight.set(null);
        untrack(() => {
          this.#highlightedElement = null;
        });
      }
      untrack(() => {
        this.#itemsVersion += 1;
      });
    };
  }

  #isItemElementVisible(el: HTMLElement): boolean {
    if (!el.isConnected || el.hidden) return false;
    const win = el.ownerDocument?.defaultView;
    if (win) {
      const style = win.getComputedStyle(el);
      if (
        style.display === 'none' ||
        style.visibility === 'hidden' ||
        style.visibility === 'collapse'
      ) {
        return false;
      }
    }
    return true;
  }

  getConnectedItems(): MenuItemEntry[] {
    this.#ensureSorted();
    return this.#items.filter((item) => item.element.isConnected);
  }

  getItemElements(): HTMLElement[] {
    this.#ensureSorted();
    return this.#items.map((item) => item.element);
  }

  getFocusableItems(): MenuItemEntry[] {
    this.#ensureSorted();
    return this.#items.filter(
      (item) =>
        this.#isItemElementVisible(item.element) &&
        !(item.isNativelyDisabled?.() ?? false) &&
        !item.element.hasAttribute('disabled'),
    );
  }

  getEnabledItems(): MenuItemEntry[] {
    this.#ensureSorted();
    return this.#items.filter(
      (item) => !item.isDisabled() && this.#isItemElementVisible(item.element),
    );
  }

  getItemLabels(): Array<string | null> {
    this.#ensureSorted();
    return this.#items.map((item) => {
      if (
        item.isDisabled() ||
        (item.isNativelyDisabled?.() ?? false) ||
        item.element.hasAttribute('disabled') ||
        !this.#isItemElementVisible(item.element)
      ) {
        return null;
      }
      const label = item.getLabel();
      return label.length > 0 ? label : null;
    });
  }

  getActiveIndex(): number | null {
    const current = this.#highlight.current;
    if (!current) return null;
    this.#ensureSorted();
    const idx = this.#items.findIndex((i) => i.element === current);
    return idx === -1 ? null : idx;
  }

  highlightIndex(
    index: number,
    focus = true,
    reason: MenuRootHighlightEventReason = REASONS.keyboard,
    event?: Event,
  ): void {
    this.#ensureSorted();
    const entry = this.#items[index];
    if (entry && !entry.isDisabled()) {
      this.setHighlightedElement(entry.element, focus, focus, reason, event);
    }
  }

  #openHighlightTarget: 'first' | 'last' | null = null;

  setOpenHighlightTarget(target: 'first' | 'last' | null): void {
    this.#openHighlightTarget = target;
  }

  peekOpenHighlightTarget(): 'first' | 'last' | null {
    return this.#openHighlightTarget;
  }

  consumeOpenHighlightTarget(): 'first' | 'last' | null {
    const target = this.#openHighlightTarget;
    this.#openHighlightTarget = null;
    return target;
  }

  moveHighlight(
    delta: 1 | -1 | 'first' | 'last',
    focus = true,
    skipDisabled = false,
    reason: MenuRootHighlightEventReason = REASONS.keyboard,
    event?: Event,
  ): void {
    const list = skipDisabled ? this.getEnabledItems() : this.getFocusableItems();
    if (list.length === 0) return;

    const effectiveFocus = this.virtualFocus ? false : focus;
    const effectiveScroll = this.virtualFocus ? true : focus;

    if (delta === 'first') {
      this.setHighlightedElement(list[0]!.element, effectiveFocus, effectiveScroll, reason, event);
      return;
    }
    if (delta === 'last') {
      this.setHighlightedElement(
        list[list.length - 1]!.element,
        effectiveFocus,
        effectiveScroll,
        reason,
        event,
      );
      return;
    }

    const current = this.#highlight.current;
    const currentIdx = current ? list.findIndex((i) => i.element === current) : -1;

    let nextIdx: number;
    if (currentIdx === -1) {
      nextIdx = delta > 0 ? 0 : list.length - 1;
    } else {
      nextIdx = currentIdx + delta;
      if (nextIdx < 0 || nextIdx >= list.length) {
        if (this.virtualFocus && this.allowEscape) {
          this.setHighlightedElement(null, false, false, reason, event);
          return;
        }
        if (this.loopFocus) {
          nextIdx = (nextIdx + list.length) % list.length;
        } else {
          nextIdx = Math.max(0, Math.min(list.length - 1, nextIdx));
        }
      }
    }

    this.setHighlightedElement(
      list[nextIdx]!.element,
      effectiveFocus,
      effectiveScroll,
      reason,
      event,
    );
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

  clearRequestedOpen(): void {
    this.#requestedOpen = false;
  }

  clearAfterUnmount(): void {
    this.setHighlightedElement(null, false, false, REASONS.none);
    this.#isTyping = false;
    this.#allowMouseEnter = false;
    if (!this.nested) {
      this.allowMouseUpTrigger = false;
    }
    untrack(() => {
      this.context.stickIfOpen = false;
      this.#preventUnmountingOnClose = false;
      // A trigger press during the exit writes the pressed trigger and `#requestedOpen = true`,
      // but a controlled `open` prop may not have committed yet. Keep that trigger instead of
      // clearing it when the exit animation completes.
      if (!this.#requestedOpen) {
        this.#openChangeReason = null;
        this.#activeTriggerId = null;
        this.#options.onActiveTriggerChange?.(null);
        if (this.context.triggerElements.size === 1) {
          const only = this.context.triggerElements.entries().next();
          if (!only.done) {
            this.#activeTriggerElement = only.value[1];
          }
        } else {
          this.#activeTriggerElement = null;
        }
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
    const nativeEvent = details.event as Event | undefined;

    // Some mobile browsers fire `focus` and then a delayed `click` for one tap. Without this guard,
    // a menu that opened on focus would close on the click right away.
    if (
      !nextOpen &&
      details.reason !== REASONS.itemPress &&
      nativeEvent?.type === 'click' &&
      (nativeEvent as PointerEvent).pointerType === 'touch' &&
      !this.#allowTouchToClose
    ) {
      return;
    }

    if (!nextOpen && !this.open && !this.#requestedOpen) {
      if (details.reason === REASONS.imperativeAction) {
        this.floatingRootContext.dispatchOpenChange(false, details);
      }
      return;
    }

    if (
      this.open === nextOpen &&
      eventDetails.trigger === this.#activeTriggerElement &&
      this.#openChangeReason === eventDetails.reason
    ) {
      return;
    }

    if (!nextOpen && details.trigger == null) {
      details.trigger = this.#activeTriggerElement ?? undefined;
    }

    this.#options.onOpenChange(nextOpen, details);
    if (details.isCanceled) {
      return;
    }

    this.#requestedOpen = nextOpen;
    this.floatingRootContext.dispatchOpenChange(nextOpen, details);

    if (nextOpen && details.reason === REASONS.triggerFocus) {
      this.#allowTouchToClose = false;
      this.#allowTouchToCloseTimeout.start(300, () => {
        this.#allowTouchToClose = true;
      });
    } else {
      this.#allowTouchToClose = true;
      this.#allowTouchToCloseTimeout.clear();
    }

    if (!nextOpen) {
      this.cancelSiblingClose();
      this.#isTyping = false;
      this.setHighlightedElement(null, false, false, REASONS.none);
    }

    const openedByKeyboard = nextOpen && isKeyboardOpen(details.reason, nativeEvent);
    if (
      nextOpen &&
      this.#openHighlightTarget === null &&
      details.reason === REASONS.triggerPress &&
      nativeEvent &&
      ((nativeEvent.type === 'click' && (nativeEvent as MouseEvent).detail === 0) ||
        nativeEvent.type === 'keydown' ||
        nativeEvent.type === 'keyup')
    ) {
      this.#openHighlightTarget = 'first';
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

    let nextInstantType: MenuInstantType;
    if (
      this.#menubar &&
      !this.nested &&
      (details.reason === REASONS.triggerFocus ||
        details.reason === REASONS.focusOut ||
        details.reason === REASONS.triggerHover ||
        details.reason === REASONS.listNavigation ||
        details.reason === REASONS.siblingOpen)
    ) {
      nextInstantType = 'group';
    } else {
      nextInstantType = getPressPopupInstantType(nextOpen, details.reason, nativeEvent);
    }

    const changeState = () => {
      if (nextOpen) {
        this.#preventUnmountingOnClose = false;
      } else if (shouldPreventUnmountOnClose()) {
        this.#preventUnmountingOnClose = true;
      }
      this.#openChangeReason = details.reason;
      this.#openEvent = nextOpen ? (details.event ?? null) : null;
      this.#keyboardOpen = openedByKeyboard;
      this.#instantType = nextInstantType;
      if (nextOpen) {
        if (triggerEl) {
          this.#activeTriggerElement = triggerEl;
          this.floatingRootContext.setDomReferenceElement(triggerEl);
        }
        if (resolvedTriggerId !== null) {
          this.#activeTriggerId = resolvedTriggerId;
          this.#payload = this.context.payloads.get(resolvedTriggerId);
          this.#options.onActiveTriggerChange?.(resolvedTriggerId);
        }
        if (this.nested && this.parentMenu) {
          this.parentMenu.notifySubmenuOpen(this);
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
      if (!nextOpen) {
        this.context.stickIfOpen = false;
        this.context.stickIfOpenTimeout.clear();
      }
      changeState();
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
