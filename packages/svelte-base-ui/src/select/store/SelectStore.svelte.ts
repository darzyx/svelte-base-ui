import { untrack } from 'svelte';
import { SvelteMap } from 'svelte/reactivity';
import { FloatingRootStore } from '../../floating/FloatingRootStore.svelte.js';
import type { InteractionType } from '../../floating/types.js';
import { FloatingTreeStore } from '../../floating/FloatingTreeStore.js';
import type { TransitionStatus } from '../../internals/createTransitionStatus.svelte.js';
import { defaultItemEquality } from '../../internals/itemEquality.js';
import { stringifyAsLabel, stringifyAsValue } from '../../internals/serializeValue.js';
import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
import { REASONS } from '../../internals/reasons.js';
import { attachPreventUnmountOnClose } from '../../utils/popups/popupOpenState.js';
import { HighlightTracker } from '../../utils/highlightTracker.svelte.js';
import type {
  SelectItemsProp,
  SelectRootChangeEventDetails,
  SelectRootChangeEventReason,
} from '../types.js';

export interface SelectOptionEntry {
  element: HTMLElement;
  getValue: () => any;
  getLabel: () => string;
  getTextElement?: () => HTMLElement | null;
  isDisabled: () => boolean;
}

export interface SelectStoreOptions {
  value: () => any;
  open: () => boolean;
  mounted: () => boolean;
  transitionStatus: () => TransitionStatus;
  multiple: () => boolean;
  items: () => SelectItemsProp<any> | undefined;
  isItemEqualToValue: () => ((a: any, b: any) => boolean) | undefined;
  itemToStringLabel: () => ((v: any) => string) | undefined;
  itemToStringValue: () => ((v: any) => string) | undefined;
  disabled: () => boolean;
  readOnly: () => boolean;
  required: () => boolean;
  modal: () => boolean;
  highlightItemOnHover: () => boolean;
  floatingId: () => string;
  triggerId: () => string;
  onValueChange: (value: any, eventDetails: ReturnType<typeof createChangeEventDetails<SelectRootChangeEventReason>>) => void;
  commitValue: (value: any) => void;
  onOpenChange: (open: boolean, eventDetails: SelectRootChangeEventDetails) => void;
  commitOpen: (open: boolean) => void;
  onOpenChangeComplete?: (open: boolean) => void;
  onForceUnmount: () => void;
}

export class SelectStore {
  readonly floatingRootContext: FloatingRootStore;
  readonly floatingTreeRoot = new FloatingTreeStore();
  readonly onOpenChangeComplete?: ((open: boolean) => void) | undefined;

  #options: SelectStoreOptions;
  #triggerElement = $state.raw<HTMLElement | null>(null);
  #valueElement = $state.raw<HTMLElement | null>(null);
  #popupElement = $state.raw<HTMLElement | null>(null);
  #positionerElement = $state.raw<HTMLElement | null>(null);
  #listElement = $state.raw<HTMLElement | null>(null);
  #openMethod = $state<InteractionType | null>(null);
  #labelId = $state<string | undefined>(undefined);
  #hasListPart = $state(false);
  #scrollUpArrowVisible = $state(false);
  #scrollDownArrowVisible = $state(false);
  #preventUnmountingOnClose = $state(false);
  #floatingInteractionProps = $state.raw<Record<string, any>>({});

  // O(1) highlight keyed by element identity + lazy sort
  #items: SelectOptionEntry[] = [];
  #itemsDirty = false;
  #highlight = new HighlightTracker();
  #isTyping = false;
  // Reactive registry of mounted item labels (value -> label) for <Select.Value>
  #registeredLabels = new SvelteMap<any, string>();

  constructor(options: SelectStoreOptions) {
    this.#options = options;
    this.onOpenChangeComplete = options.onOpenChangeComplete;

    this.floatingRootContext = new FloatingRootStore({
      open: options.open,
      transitionStatus: options.transitionStatus,
      floatingId: () => this.floatingId,
      nested: false,
      syncOnly: true,
      onOpenChange: (nextOpen, details) => {
        this.setOpen(nextOpen, details as SelectRootChangeEventDetails);
      },
    });
  }

  get value(): any {
    return this.#options.value();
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

  get multiple(): boolean {
    return this.#options.multiple();
  }

  get disabled(): boolean {
    return this.#options.disabled();
  }

  get readOnly(): boolean {
    return this.#options.readOnly();
  }

  get required(): boolean {
    return this.#options.required();
  }

  get modal(): boolean {
    return this.#options.modal();
  }

  get highlightItemOnHover(): boolean {
    return this.#options.highlightItemOnHover();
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

  get triggerId(): string {
    return this.#options.triggerId();
  }

  get isTyping(): boolean {
    return this.#isTyping;
  }

  setIsTyping(typing: boolean): void {
    this.#isTyping = typing;
  }

  get valueElement(): HTMLElement | null {
    return this.#valueElement;
  }

  setValueElement(el: HTMLElement | null): void {
    untrack(() => {
      this.#valueElement = el;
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

  get triggerElement(): HTMLElement | null {
    return this.#triggerElement;
  }

  setTriggerElement(el: HTMLElement | null): void {
    untrack(() => {
      this.#triggerElement = el;
      this.floatingRootContext.setDomReferenceElement(el);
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
      this.floatingRootContext.setFloatingElement(el);
    });
  }

  get listElement(): HTMLElement | null {
    return this.#listElement;
  }

  setListElement(el: HTMLElement | null): void {
    untrack(() => {
      this.#listElement = el;
      this.#hasListPart = el !== null;
    });
  }

  get hasListPart(): boolean {
    return this.#hasListPart;
  }

  get labelId(): string | undefined {
    return this.#labelId;
  }

  setLabelId(id: string | undefined): void {
    untrack(() => {
      this.#labelId = id;
    });
  }

  get scrollUpArrowVisible(): boolean {
    return this.#scrollUpArrowVisible;
  }

  get scrollDownArrowVisible(): boolean {
    return this.#scrollDownArrowVisible;
  }

  updateScrollArrows(el: HTMLElement | null): void {
    if (!el) return;
    const up = el.scrollTop > 1;
    const down = el.scrollTop + el.clientHeight < el.scrollHeight - 1;
    untrack(() => {
      this.#scrollUpArrowVisible = up;
      this.#scrollDownArrowVisible = down;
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
      el.scrollIntoView?.({ block: 'nearest' });
    }
  }

  isEqual(a: any, b: any): boolean {
    const cmp = this.#options.isItemEqualToValue();
    return cmp ? cmp(a, b) : defaultItemEquality(a, b);
  }

  isSelected(itemValue: any): boolean {
    const val = this.value;
    if (this.multiple) {
      if (!Array.isArray(val)) return false;
      return val.some((v) => this.isEqual(itemValue, v));
    }
    if (val === null || val === undefined) return false;
    return this.isEqual(itemValue, val);
  }

  isEmpty(): boolean {
    const val = this.value;
    if (this.multiple) {
      return !Array.isArray(val) || val.length === 0;
    }
    return val === null || val === undefined || val === '';
  }

  getLabelForValue(val: any): string {
    if (val === null || val === undefined) return '';

    const itemsProp = this.#options.items();
    if (itemsProp) {
      if (Array.isArray(itemsProp)) {
        for (const entry of itemsProp) {
          if (entry && typeof entry === 'object' && 'value' in entry && 'label' in entry) {
            if (this.isEqual(entry.value, val)) {
              return String(entry.label);
            }
          }
        }
      } else if (typeof itemsProp === 'object') {
        const key = String(val);
        if (key in itemsProp) {
          return (itemsProp as Record<string, string>)[key] ?? '';
        }
      }
    }

    for (const [k, label] of this.#registeredLabels.entries()) {
      if (this.isEqual(k, val)) {
        return label;
      }
    }

    return stringifyAsLabel(val, this.#options.itemToStringLabel());
  }

  getSerializedValue(val: any): string {
    return stringifyAsValue(val, this.#options.itemToStringValue());
  }

  selectItem(itemValue: any, event?: Event): void {
    if (this.disabled || this.readOnly) return;

    let nextValue: any;
    if (this.multiple) {
      const current = Array.isArray(this.value) ? this.value : [];
      const exists = current.some((v) => this.isEqual(itemValue, v));
      // Always reassign a fresh array (never mutate $state proxy in place)
      nextValue = exists
        ? current.filter((v) => !this.isEqual(itemValue, v))
        : [...current, itemValue];
    } else {
      nextValue = itemValue;
    }

    const details = createChangeEventDetails<SelectRootChangeEventReason>(
      REASONS.itemPress,
      event as MouseEvent | PointerEvent | KeyboardEvent | undefined,
    );
    this.#options.onValueChange(nextValue, details);
    if (!details.isCanceled) {
      this.#options.commitValue(nextValue);
    }

    if (!this.multiple) {
      this.setOpen(
        false,
        createChangeEventDetails(
          REASONS.itemPress,
          event as MouseEvent | PointerEvent | KeyboardEvent | undefined,
        ),
      );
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

  registerItem(entry: SelectOptionEntry): () => void {
    this.#items.push(entry);
    this.#itemsDirty = true;
    untrack(() => {
      const val = entry.getValue();
      const label = entry.getLabel();
      if (label) {
        this.#registeredLabels.set(val, label);
      }
    });

    return () => {
      const idx = this.#items.indexOf(entry);
      if (idx !== -1) this.#items.splice(idx, 1);
      if (this.#highlight.current === entry.element) {
        this.#highlight.set(null);
      }
    };
  }

  getAlignmentTextElement(): HTMLElement | null {
    const enabled = this.getEnabledItems();
    if (enabled.length === 0) return null;
    const selected = enabled.find((e) => this.isSelected(e.getValue()));
    const target = selected ?? (this.isEmpty() ? enabled[0] : undefined);
    if (!target) return null;
    const textEl = target.getTextElement?.();
    return textEl && textEl.isConnected ? textEl : target.element;
  }

  findOptionBySerializedValue(raw: string): { found: boolean; value: any } {
    this.#ensureSorted();
    for (const entry of this.#items) {
      if (entry.isDisabled()) continue;
      const val = entry.getValue();
      if (this.getSerializedValue(val) === raw || entry.getLabel() === raw) {
        return { found: true, value: val };
      }
    }
    const itemsProp = this.#options.items();
    if (Array.isArray(itemsProp)) {
      for (const entry of itemsProp) {
        const candidate =
          entry && typeof entry === 'object' && 'value' in entry && 'label' in entry
            ? entry.value
            : entry;
        if (
          this.getSerializedValue(candidate) === raw ||
          this.getLabelForValue(candidate) === raw
        ) {
          return { found: true, value: candidate };
        }
      }
    } else if (itemsProp && typeof itemsProp === 'object') {
      for (const [k, label] of Object.entries(itemsProp)) {
        if (k === raw || label === raw) {
          return { found: true, value: k };
        }
      }
    }
    return { found: false, value: null };
  }

  updateItemLabel(val: any, label: string): void {
    if (!label) return;
    untrack(() => {
      this.#registeredLabels.set(val, label);
    });
  }

  getEnabledItems(): SelectOptionEntry[] {
    this.#ensureSorted();
    return this.#items.filter((i) => !i.isDisabled() && i.element.isConnected);
  }

  getItemLabels(): Array<string | null> {
    this.#ensureSorted();
    return this.#items.map((i) => (i.isDisabled() ? null : i.getLabel()));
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

  #openHighlightFallback: 'first' | 'last' = 'first';

  setOpenHighlightFallback(target: 'first' | 'last'): void {
    this.#openHighlightFallback = target;
  }

  highlightSelectedOrFirst(focus = true): void {
    const enabled = this.getEnabledItems();
    if (enabled.length === 0) return;
    const fallback = this.#openHighlightFallback;
    this.#openHighlightFallback = 'first';
    const selected = enabled.find((e) => this.isSelected(e.getValue()));
    this.setHighlightedElement(
      (selected ?? (fallback === 'last' ? enabled[enabled.length - 1]! : enabled[0]!)).element,
      focus,
    );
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
      nextIdx = Math.max(0, Math.min(enabled.length - 1, currentIdx + delta));
    }
    this.setHighlightedElement(enabled[nextIdx]!.element, focus);
  }

  clearAfterUnmount(): void {
    this.#highlight.set(null);
    this.#isTyping = false;
    untrack(() => {
      this.#preventUnmountingOnClose = false;
    });
  }

  setOpen = (
    nextOpen: boolean,
    eventDetails: Omit<SelectRootChangeEventDetails, 'preventUnmountOnClose'> & {
      preventUnmountOnClose?: () => void;
    },
  ): void => {
    if (nextOpen && this.disabled) {
      return;
    }

    const shouldPreventUnmount = attachPreventUnmountOnClose(eventDetails);
    const details = eventDetails as SelectRootChangeEventDetails;

    this.#options.onOpenChange(nextOpen, details);
    if (details.isCanceled) {
      return;
    }

    this.floatingRootContext.dispatchOpenChange(nextOpen, details);

    if (nextOpen) {
      this.#preventUnmountingOnClose = false;
    } else if (shouldPreventUnmount()) {
      this.#preventUnmountingOnClose = true;
    }

    this.#options.commitOpen(nextOpen);
  };

  forceUnmount(): void {
    this.#options.onForceUnmount();
  }
}
