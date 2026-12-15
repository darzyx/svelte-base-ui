import { untrack } from 'svelte';
import { FloatingRootStore } from '../../floating/FloatingRootStore.svelte.js';
import type { InteractionType } from '../../floating/types.js';
import { FloatingTreeStore } from '../../floating/FloatingTreeStore.js';
import type { Side } from '../../internals/createAnchorPositioning.svelte.js';
import type { TransitionStatus } from '../../internals/createTransitionStatus.svelte.js';
import {
  compareItemEquality,
  defaultItemEquality,
  findItemIndex,
  findSelectionIndex,
  removeItem,
  selectedValueIncludes,
} from '../../internals/itemEquality.js';
import {
  hasNullItemLabel,
  resolveSelectedLabel,
  stringifyAsLabel,
  stringifyAsValue,
  type ItemsInput,
} from '../../internals/resolveValueLabel.js';
import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
import { REASONS } from '../../internals/reasons.js';
import { attachPreventUnmountOnClose } from '../../utils/popups/popupOpenState.js';
import { HighlightTracker } from '../../utils/highlightTracker.svelte.js';
import { getMaxScrollOffset, normalizeScrollOffset } from '../utils.js';
import type {
  SelectItemsProp,
  SelectRootChangeEventDetails,
  SelectRootChangeEventReason,
} from '../types.js';

export interface SelectOptionEntry {
  element: HTMLElement;
  getValue: () => any;
  getLabel: () => string | null;
  getTextElement: () => HTMLElement | null;
  isDisabled: () => boolean;
}

export interface SelectSelectionState {
  allowSelectedMouseUp: boolean;
  allowUnselectedMouseUp: boolean;
  dragY: number;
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
  onValueChange: (
    value: any,
    eventDetails: ReturnType<typeof createChangeEventDetails<SelectRootChangeEventReason>>,
  ) => void;
  commitValue: (value: any) => void;
  onOpenChange: (open: boolean, eventDetails: SelectRootChangeEventDetails) => void;
  commitOpen: (open: boolean) => void;
  onOpenChangeComplete?: (open: boolean) => void;
  onForceUnmount: () => void;
  onCloseBlurField?: () => void;
}

export class SelectStore {
  readonly floatingRootContext: FloatingRootStore;
  readonly floatingTreeRoot = new FloatingTreeStore();
  readonly onOpenChangeComplete?: ((open: boolean) => void) | undefined;

  // Non-reactive mutable state shared across Select parts
  readonly selectionState: SelectSelectionState = {
    allowSelectedMouseUp: false,
    allowUnselectedMouseUp: false,
    dragY: 0,
  };
  alignItemWithTriggerActive = false;
  scrollHandler: ((scroller: HTMLElement) => void) | null = null;
  initialValue: any;

  #options: SelectStoreOptions;
  #triggerElement = $state.raw<HTMLElement | null>(null);
  #valueElement = $state.raw<HTMLElement | null>(null);
  #popupElement = $state.raw<HTMLElement | null>(null);
  #positionerElement = $state.raw<HTMLElement | null>(null);
  #listElement = $state.raw<HTMLElement | null>(null);
  #openMethod = $state<InteractionType | null>(null);
  #previousOpenMethod: InteractionType | null = null;
  #labelId = $state<string | undefined>(undefined);
  #hasListPart = $state(false);
  #forceMount = $state(false);
  #popupSide = $state<Side | null>(null);
  #scrollUpArrowVisible = $state(false);
  #scrollDownArrowVisible = $state(false);
  #hasScrollArrows = $state(false);
  #scrollArrowsMountedCount = 0;
  #preventUnmountingOnClose = $state(false);
  #floatingInteractionProps = $state.raw<Record<string, any>>({});
  #triggerInteractionProps = $state.raw<Record<string, any>>({});
  #customPopupId = $state<string | undefined>(undefined);

  // O(1) highlight keyed by element identity + lazy DOM-order sort
  #items: SelectOptionEntry[] = [];
  #itemsDirty = false;
  #itemsVersion = $state(0);
  #prevItemCount = 0;
  #reconcileScheduled = false;
  #highlight = new HighlightTracker();
  #isTyping = false;
  #openHighlightFallback: 'first' | 'last' | null = null;

  constructor(options: SelectStoreOptions) {
    this.#options = options;
    this.onOpenChangeComplete = options.onOpenChangeComplete;
    this.initialValue = untrack(() => options.value());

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

  get items(): SelectItemsProp<any> | undefined {
    return this.#options.items();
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

  get forceMount(): boolean {
    return this.#forceMount;
  }

  setForceMount(val: boolean): void {
    untrack(() => {
      this.#forceMount = val;
    });
  }

  get popupSide(): Side | null {
    return this.#popupSide;
  }

  setPopupSide(side: Side | null): void {
    untrack(() => {
      this.#popupSide = side;
    });
  }

  get hasScrollArrows(): boolean {
    return this.#hasScrollArrows;
  }

  registerScrollArrow(): () => void {
    this.#scrollArrowsMountedCount += 1;
    untrack(() => {
      this.#hasScrollArrows = true;
    });
    return () => {
      this.#scrollArrowsMountedCount = Math.max(0, this.#scrollArrowsMountedCount - 1);
      if (this.#scrollArrowsMountedCount === 0) {
        untrack(() => {
          this.#hasScrollArrows = false;
        });
      }
    };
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
    return this.#openMethod ?? this.#previousOpenMethod;
  }

  set openMethod(val: InteractionType | null) {
    untrack(() => {
      if (val !== null) {
        this.#previousOpenMethod = val;
      }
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

  setLabelId(
    id: string | undefined | ((currentId: string | undefined) => string | undefined),
  ): void {
    untrack(() => {
      this.#labelId = typeof id === 'function' ? id(this.#labelId) : id;
    });
  }

  get scrollUpArrowVisible(): boolean {
    return this.#scrollUpArrowVisible;
  }

  get scrollDownArrowVisible(): boolean {
    return this.#scrollDownArrowVisible;
  }

  setScrollArrowVisibility(up: boolean, down: boolean): void {
    untrack(() => {
      this.#scrollUpArrowVisible = up;
      this.#scrollDownArrowVisible = down;
    });
  }

  handleScrollArrowVisibility(scroller: HTMLElement | null): void {
    if (!scroller) return;
    const maxScrollTop = getMaxScrollOffset(scroller.scrollHeight, scroller.clientHeight);
    const scrollTop = normalizeScrollOffset(scroller.scrollTop, maxScrollTop);
    const up = scrollTop > 0;
    const down = scrollTop < maxScrollTop;
    untrack(() => {
      this.#scrollUpArrowVisible = up;
      this.#scrollDownArrowVisible = down;
    });
  }

  updateScrollArrows(el: HTMLElement | null): void {
    this.handleScrollArrowVisibility(el);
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

  pointerModality = false;

  get highlightedElement(): HTMLElement | null {
    return this.#highlight.current;
  }

  isHighlighted(el: HTMLElement | null): boolean {
    return this.#highlight.isHighlighted(el);
  }

  setHighlightedElement(el: HTMLElement | null, focus = false, scroll = focus): void {
    this.#highlight.set(el);
    if (focus && el) {
      el.focus({ preventScroll: true });
      if (scroll) {
        el.scrollIntoView?.({ block: 'nearest' });
      }
    }
  }

  getComparer(): (itemValue: any, selectedValue: any) => boolean {
    return this.#options.isItemEqualToValue() ?? defaultItemEquality;
  }

  isEqual(a: any, b: any): boolean {
    return compareItemEquality(a, b, this.getComparer());
  }

  isSelected(itemValue: any): boolean {
    const val = this.value;
    const comparer = this.getComparer();
    if (this.multiple) {
      if (!Array.isArray(val)) return false;
      return selectedValueIncludes(val, itemValue, comparer);
    }
    return compareItemEquality(itemValue, val, comparer);
  }

  get hasSelectedValue(): boolean {
    const val = this.value;
    if (val == null) {
      return false;
    }
    if (this.multiple) {
      return Array.isArray(val) && val.length > 0;
    }
    return stringifyAsValue(val, this.#options.itemToStringValue()) !== '';
  }

  isEmpty(): boolean {
    return !this.hasSelectedValue;
  }

  hasNullItemLabel(enabled: boolean): boolean {
    if (!enabled) return false;
    return hasNullItemLabel(this.#options.items() as ItemsInput);
  }

  getResolvedLabel(val: any): unknown {
    return resolveSelectedLabel(
      val,
      this.#options.items() as ItemsInput,
      this.#options.itemToStringLabel(),
    );
  }

  getLabelForValue(val: any): string {
    const resolved = this.getResolvedLabel(val);
    return resolved == null ? '' : String(resolved);
  }

  getSerializedValue(val: any): string {
    return stringifyAsValue(val, this.#options.itemToStringValue());
  }

  setValue(
    nextValue: any,
    eventDetails: ReturnType<typeof createChangeEventDetails<SelectRootChangeEventReason>>,
  ): void {
    this.#options.onValueChange(nextValue, eventDetails);
    if (!eventDetails.isCanceled) {
      this.#options.commitValue(nextValue);
    }
  }

  selectItem(itemValue: any, event?: Event): void {
    if (this.disabled || this.readOnly) return;

    const comparer = this.getComparer();
    let nextValue: any;
    if (this.multiple) {
      const current = Array.isArray(this.value) ? this.value : [];
      const exists = selectedValueIncludes(current, itemValue, comparer);
      // Always reassign a fresh array (never mutate $state proxy in place)
      nextValue = exists ? removeItem(current, itemValue, comparer) : [...current, itemValue];
    } else {
      nextValue = itemValue;
    }

    const details = createChangeEventDetails<SelectRootChangeEventReason>(
      REASONS.itemPress,
      event as MouseEvent | PointerEvent | KeyboardEvent | undefined,
    );
    this.setValue(nextValue, details);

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

  get itemsVersion(): number {
    return this.#itemsVersion;
  }

  notifyItemChanged(): void {
    this.#prevItemCount = Math.max(this.#prevItemCount, this.#items.length);
    this.#itemsDirty = true;
    untrack(() => {
      this.#itemsVersion += 1;
    });
    this.#scheduleReconcile();
  }

  #scheduleReconcile(): void {
    if (this.#reconcileScheduled) return;
    this.#reconcileScheduled = true;
    queueMicrotask(() => {
      this.#reconcileScheduled = false;
      this.#reconcileItems();
    });
  }

  #reconcileItems(): void {
    this.#ensureSorted();
    const connected = this.#items.filter((i) => i.element.isConnected);
    const values = connected.map((i) => i.getValue());
    const prevCount = this.#prevItemCount;
    this.#prevItemCount = connected.length;

    if (values.length === 0) {
      return;
    }

    const comparer = this.getComparer();
    const val = untrack(() => this.value);
    const isMultiple = untrack(() => this.multiple);
    const eventDetails = createChangeEventDetails<SelectRootChangeEventReason>(REASONS.none);

    if (prevCount !== 0 && !isMultiple && val !== null && val !== undefined) {
      const selectedValueIndex = findItemIndex(values, val, comparer);
      if (selectedValueIndex === -1) {
        const initialSelectedValue = this.initialValue;
        const hasInitial =
          initialSelectedValue != null &&
          findItemIndex(values, initialSelectedValue, comparer) !== -1;
        const nextValue = hasInitial ? initialSelectedValue : null;
        this.setValue(nextValue, eventDetails);
      }
    }

    if (prevCount !== 0 && isMultiple && Array.isArray(val)) {
      const nextValue = val.filter(
        (selectedItemValue) => findItemIndex(values, selectedItemValue, comparer) !== -1,
      );
      if (nextValue.length !== val.length) {
        this.setValue(nextValue, eventDetails);
      }
    }

    if (untrack(() => this.open) && this.alignItemWithTriggerActive) {
      this.setScrollArrowVisibility(false, false);
      if (this.#positionerElement) {
        this.#positionerElement.style.height = '';
      }
      if (this.#popupElement) {
        this.#popupElement.style.height = '';
      }
    }
  }

  registerItem(entry: SelectOptionEntry): () => void {
    this.#items.push(entry);
    this.#itemsDirty = true;
    untrack(() => {
      this.#itemsVersion += 1;
    });
    this.#scheduleReconcile();

    return () => {
      this.#prevItemCount = Math.max(this.#prevItemCount, this.#items.length);
      const idx = this.#items.indexOf(entry);
      if (idx !== -1) this.#items.splice(idx, 1);
      if (this.#highlight.current === entry.element) {
        this.#highlight.set(null);
      }
      untrack(() => {
        this.#itemsVersion += 1;
      });
      this.#scheduleReconcile();
    };
  }

  /**
   * Returns the `<Select.ItemText>` element of the first selected item (in rendered DOM order),
   * or of the first item when no value is selected. Returns `null` if no `<Select.ItemText>`
   * element is rendered (matching upstream `SelectPopup.tsx:261-269`).
   */
  getAlignmentTextElement(): HTMLElement | null {
    const items = this.getConnectedItems();
    if (items.length === 0) return null;
    const selected = items.find((e) => this.isSelected(e.getValue()));
    if (selected) {
      const textEl = selected.getTextElement();
      return textEl && textEl.isConnected ? textEl : null;
    }
    if (!this.hasSelectedValue) {
      const firstTextEl = items[0]!.getTextElement();
      return firstTextEl && firstTextEl.isConnected ? firstTextEl : null;
    }
    return null;
  }

  handleAutofill(rawValue: string, event: Event): void {
    if (this.disabled || this.readOnly) {
      return;
    }
    const details = createChangeEventDetails<SelectRootChangeEventReason>(REASONS.none, event);
    this.setForceMount(true);

    queueMicrotask(() => {
      if (this.multiple || this.disabled || this.readOnly) {
        return;
      }

      const items = this.getConnectedItems();
      const nextValueLower = rawValue.toLowerCase();
      const itemToStringValue = this.#options.itemToStringValue();
      const itemToStringLabel = this.#options.itemToStringLabel();

      let matchingIndex = items.findIndex((entry) => {
        const candidate = entry.getValue();
        return (
          stringifyAsValue(candidate, itemToStringValue).toLowerCase() === nextValueLower ||
          stringifyAsLabel(candidate, itemToStringLabel).toLowerCase() === nextValueLower
        );
      });

      if (matchingIndex === -1) {
        matchingIndex = items.findIndex((entry) => {
          const renderedLabel = entry.getLabel();
          return renderedLabel != null && renderedLabel.toLowerCase() === nextValueLower;
        });
      }

      if (matchingIndex !== -1) {
        const matchingValue = items[matchingIndex]!.getValue();
        if (matchingValue != null) {
          this.setValue(matchingValue, details);
        }
      }
    });
  }

  getConnectedItems(): SelectOptionEntry[] {
    this.#ensureSorted();
    return this.#items.filter((i) => i.element.isConnected);
  }

  getEnabledItems(): SelectOptionEntry[] {
    this.#ensureSorted();
    return this.#items.filter((i) => !i.isDisabled() && i.element.isConnected);
  }

  getItemElements(): Array<HTMLElement | null> {
    return this.getConnectedItems().map((i) => i.element);
  }

  getItemLabels(): Array<string | null> {
    return this.getConnectedItems().map((i) => i.getLabel());
  }

  isItemDisabledAt(index: number): boolean {
    const items = this.getConnectedItems();
    const entry = items[index];
    return entry ? entry.isDisabled() : false;
  }

  getItemValueAt(index: number): any {
    const items = this.getConnectedItems();
    return items[index]?.getValue();
  }

  getActiveIndex(): number | null {
    const current = this.#highlight.current;
    if (!current) return null;
    const items = this.getConnectedItems();
    const idx = items.findIndex((i) => i.element === current);
    return idx === -1 ? null : idx;
  }

  getSelectedIndex(): number | null {
    const items = this.getConnectedItems();
    if (items.length === 0) return null;
    const values = items.map((i) => i.getValue());
    return findSelectionIndex(values, this.value, this.getComparer(), this.multiple);
  }

  highlightIndex(index: number, focus = true, scroll = focus): void {
    const items = this.getConnectedItems();
    const entry = items[index];
    if (entry && !entry.isDisabled()) {
      this.setHighlightedElement(entry.element, focus, scroll);
    }
  }

  setOpenHighlightFallback(target: 'first' | 'last' | null): void {
    this.#openHighlightFallback = target;
  }

  highlightSelectedOrFirst(focus = true): void {
    this.pointerModality = false;
    const items = this.getConnectedItems();
    const fallback = this.#openHighlightFallback;
    this.#openHighlightFallback = null;
    if (items.length === 0) return;

    // First selected item in rendered DOM order (works across single, multiple, and groups)
    const selected = items.find((e) => !e.isDisabled() && this.isSelected(e.getValue()));
    if (selected) {
      // Do not scrollIntoView when aligned positioning owns scrollTop
      this.setHighlightedElement(
        selected.element,
        focus,
        focus && !this.alignItemWithTriggerActive,
      );
      return;
    }

    const enabled = items.filter((e) => !e.isDisabled());
    if (enabled.length === 0) return;

    if (fallback || this.openMethod === 'keyboard') {
      const target = fallback === 'last' ? enabled[enabled.length - 1]! : enabled[0]!;
      this.setHighlightedElement(target.element, focus, focus && !this.alignItemWithTriggerActive);
    }
  }

  moveHighlight(delta: 1 | -1 | 'first' | 'last', focus = true): void {
    this.pointerModality = false;
    const list = this.getConnectedItems();
    if (list.length === 0) return;
    if (delta === 'first') {
      this.setHighlightedElement(list[0]!.element, focus);
      return;
    }
    if (delta === 'last') {
      this.setHighlightedElement(list[list.length - 1]!.element, focus);
      return;
    }
    const current = this.#highlight.current;
    const currentIdx = current ? list.findIndex((i) => i.element === current) : -1;
    let nextIdx: number;
    if (currentIdx === -1) {
      nextIdx = delta > 0 ? 0 : list.length - 1;
    } else {
      // If a boundary item is already highlighted, but focus is elsewhere inside the popup
      // (e.g., on a "Select all" button), focus the already-highlighted item first.
      if (
        focus &&
        current &&
        document.activeElement !== current &&
        ((delta > 0 && currentIdx === 0) || (delta < 0 && currentIdx === list.length - 1))
      ) {
        this.setHighlightedElement(current, true);
        return;
      }
      nextIdx = Math.max(0, Math.min(list.length - 1, currentIdx + delta));
    }
    this.setHighlightedElement(list[nextIdx]!.element, focus);
  }

  clearAfterUnmount(): void {
    this.#highlight.set(null);
    this.pointerModality = false;
    this.#isTyping = false;
    this.#openHighlightFallback = null;
    this.#previousOpenMethod = null;
    untrack(() => {
      this.#openMethod = null;
      this.#scrollUpArrowVisible = false;
      this.#scrollDownArrowVisible = false;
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
    } else {
      this.#preventUnmountingOnClose = shouldPreventUnmount();
    }

    this.#options.commitOpen(nextOpen);

    if (
      !nextOpen &&
      (details.reason === REASONS.focusOut || details.reason === REASONS.outsidePress)
    ) {
      this.#options.onCloseBlurField?.();
    }
  };

  forceUnmount(): void {
    this.#options.onForceUnmount();
  }
}
