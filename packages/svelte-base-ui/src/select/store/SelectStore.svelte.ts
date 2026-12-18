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
import {
  createChangeEventDetails,
  createGenericEventDetails,
} from '../../internals/createBaseUIEventDetails.js';
import { REASONS } from '../../internals/reasons.js';
import {
  attachPreventUnmountOnClose,
  getPressPopupInstantType,
} from '../../utils/popups/popupOpenState.js';
import { isKeyboardOpen } from '../../utils/isKeyboardOpen.js';
import { HighlightTracker } from '../../utils/highlightTracker.svelte.js';
import { getMaxScrollOffset, normalizeScrollOffset } from '../utils.js';
import type {
  SelectInstantType,
  SelectItemsProp,
  SelectRootChangeEventDetails,
  SelectRootChangeEventReason,
  SelectRootHighlightEventDetails,
  SelectRootHighlightEventReason,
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
  openProp?: () => boolean | undefined;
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
  filterable?: () => boolean;
  allowEscape?: () => boolean;
  resetOnPointerLeave?: () => boolean;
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
  onItemHighlighted?: (itemValue: any, eventDetails: SelectRootHighlightEventDetails) => void;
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

  /** Callback registered by SelectFilterRuntime when a multiple select toggles an item. */
  onItemToggle:
    | ((
        itemValue: unknown,
        eventDetails: ReturnType<typeof createChangeEventDetails<SelectRootChangeEventReason>>,
      ) => void)
    | null = null;

  #options: SelectStoreOptions;
  #triggerElement = $state.raw<HTMLElement | null>(null);
  #valueElement = $state.raw<HTMLElement | null>(null);
  #popupElement = $state.raw<HTMLElement | null>(null);
  #positionerElement = $state.raw<HTMLElement | null>(null);
  #listElement = $state.raw<HTMLElement | null>(null);
  #openMethod = $state<InteractionType | null>(null);
  #previousOpenMethod: InteractionType | null = null;
  #instantType = $state<SelectInstantType>(undefined);
  #keyboardOpen = $state(false);
  #navigateFromSelected = $state(false);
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

  // Open-change request tracking (matching upstream BasePopupStore)
  #requestedOpen = false;
  #appliedOpenProp: boolean | undefined;

  // Selection anchor: follows `value` while closed/opening, freezes once open settles,
  // and updates if a newly mounted/updated item matches the current value.
  #selectionAnchor: unknown;

  // O(1) highlight keyed by element identity + lazy DOM-order sort
  #items: SelectOptionEntry[] = [];
  #itemsDirty = false;
  #itemsVersion = $state(0);
  #elementsVersion = $state(0);
  #prevElements: HTMLElement[] = [];
  #prevItemValues: unknown[] = [];
  #removedSinceReconcile = false;
  #reconcileScheduled = false;
  #highlight = new HighlightTracker();
  #highlightedItemId = $state<string | undefined>(undefined);
  #isTyping = false;
  #openHighlightFallback: 'first' | 'last' | null = null;

  // Highlight reporting (`onItemHighlighted`)
  #pendingHighlight: { reason: SelectRootHighlightEventReason; event?: Event | undefined } | null =
    null;
  #reportedHighlight: { index: number | null; value: any } = {
    index: null,
    value: undefined,
  };

  constructor(options: SelectStoreOptions) {
    this.#options = options;
    this.onOpenChangeComplete = options.onOpenChangeComplete;
    this.initialValue = untrack(() => options.value());
    this.#selectionAnchor = this.initialValue;
    this.#appliedOpenProp = untrack(() => options.openProp?.());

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

  get filterable(): boolean {
    return this.#options.filterable?.() ?? false;
  }

  get allowEscape(): boolean {
    return this.#options.allowEscape?.() ?? false;
  }

  get resetOnPointerLeave(): boolean {
    return this.#options.resetOnPointerLeave?.() ?? true;
  }

  get instantType(): SelectInstantType {
    return this.#instantType;
  }

  setInstantType(val: SelectInstantType): void {
    if (this.#instantType !== val) {
      untrack(() => {
        this.#instantType = val;
      });
    }
  }

  get keyboardOpen(): boolean {
    return this.#keyboardOpen;
  }

  set keyboardOpen(val: boolean) {
    untrack(() => {
      this.#keyboardOpen = val;
      if (!val) {
        this.#openHighlightFallback = null;
      }
    });
  }

  get navigateFromSelected(): boolean {
    return this.#navigateFromSelected;
  }

  set navigateFromSelected(val: boolean) {
    untrack(() => {
      this.#navigateFromSelected = val;
    });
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

  get highlightedItemId(): string | undefined {
    return this.#highlightedItemId;
  }

  isHighlighted(el: HTMLElement | null): boolean {
    return this.#highlight.isHighlighted(el);
  }

  setHighlightedElement(
    el: HTMLElement | null,
    focus = false,
    scroll = focus,
    reason: SelectRootHighlightEventReason = REASONS.none,
    event?: Event,
  ): void {
    const changed = this.#highlight.current !== el;
    if (changed) {
      this.#pendingHighlight = { reason, event };
      this.#highlight.set(el);
      untrack(() => {
        this.#highlightedItemId = el?.id || undefined;
      });
    }
    if (el) {
      if (focus) {
        el.focus({ preventScroll: true });
      }
      if (scroll) {
        el.scrollIntoView?.({ block: 'nearest' });
      }
    }
    this.syncHighlight();
  }

  syncHighlight(): void {
    const el = this.#highlight.current;
    if (el && !el.isConnected) {
      return;
    }

    untrack(() => {
      const nextId = el?.id || undefined;
      if (this.#highlightedItemId !== nextId) {
        this.#highlightedItemId = nextId;
      }
    });

    const connected = this.getConnectedItems();
    const rawIdx = el ? connected.findIndex((i) => i.element === el) : -1;
    const index = rawIdx === -1 ? null : rawIdx;
    const itemValue = index === null ? undefined : connected[index]!.getValue();
    const reported = this.#reportedHighlight;

    if (
      (index !== null && itemValue === undefined) ||
      (index === reported.index &&
        compareItemEquality(itemValue, reported.value, this.getComparer()))
    ) {
      return;
    }

    const pending = this.#pendingHighlight;
    this.#pendingHighlight = null;
    const reason = pending?.reason ?? REASONS.none;
    const event = pending?.event;
    this.#reportedHighlight = { index, value: itemValue };
    this.#options.onItemHighlighted?.(
      itemValue,
      createGenericEventDetails(reason, event as any, { index: index ?? -1 }) as any,
    );
  }

  syncOpenProp(openProp: boolean | undefined): void {
    const changed = openProp !== this.#appliedOpenProp;
    this.#appliedOpenProp = openProp;
    if (!changed || openProp === undefined) {
      return;
    }
    if (openProp !== this.#requestedOpen) {
      untrack(() => {
        this.#instantType = undefined;
        if (!openProp) {
          this.#requestedOpen = false;
          this.#keyboardOpen = false;
          this.#openHighlightFallback = null;
        }
      });
    }
  }

  syncSelectionAnchor(nextValue: unknown): void {
    this.#selectionAnchor = nextValue;
  }

  get selectionAnchor(): unknown {
    return this.#selectionAnchor;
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
    toggledItem?: { value: unknown },
  ): void {
    this.#options.onValueChange(nextValue, eventDetails);
    if (!eventDetails.isCanceled) {
      this.#options.commitValue(nextValue);
      if (toggledItem) {
        this.onItemToggle?.(toggledItem.value, eventDetails);
      }
    }
  }

  selectItem(itemValue: any, event?: Event): void {
    if (this.disabled || this.readOnly) return;

    const comparer = this.getComparer();
    const isMultiple = this.multiple;
    let nextValue: any;
    if (isMultiple) {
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
    this.setValue(nextValue, details, isMultiple ? { value: itemValue } : undefined);

    if (!isMultiple) {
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

  get elementsVersion(): number {
    return this.#elementsVersion;
  }

  notifyItemChanged(): void {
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
    const elements = connected.map((i) => i.element);
    const itemValues = connected.map((i) => i.getValue());

    const previousElements = this.#prevElements;
    const previousValues = this.#prevItemValues;
    this.#prevElements = elements;
    this.#prevItemValues = itemValues;

    const elementsChanged =
      this.#removedSinceReconcile ||
      previousElements.length !== elements.length ||
      elements.some((el, idx) => el !== previousElements[idx]);
    const hadRemoval = this.#removedSinceReconcile;
    this.#removedSinceReconcile = false;

    const comparer = this.getComparer();
    const val = untrack(() => this.value);
    const isMultiple = untrack(() => this.multiple);
    const isOpen = untrack(() => this.open);
    const isFilterable = untrack(() => this.filterable);

    const isNewItem = (itemValue: unknown, index: number) =>
      index >= previousValues.length ||
      !compareItemEquality(itemValue, previousValues[index], comparer);

    // An item that newly holds the current value takes the selected index, as when the
    // selected option mounts after the value changed. Items that were already there keep it,
    // so a selection or a controlled change while open doesn't move list navigation.
    const selectsNewItem = itemValues.some(
      (itemValue, index) =>
        isNewItem(itemValue, index) &&
        findSelectionIndex([itemValue], val, comparer, isMultiple) !== null,
    );

    if (selectsNewItem) {
      this.#selectionAnchor = val;
      if (isOpen && (!isFilterable || this.#navigateFromSelected)) {
        const nextIdx = findSelectionIndex(itemValues, val, comparer, isMultiple);
        if (nextIdx !== null) {
          const entry = connected[nextIdx];
          if (entry && !entry.isDisabled()) {
            this.setHighlightedElement(
              entry.element,
              !isFilterable,
              !isFilterable && !this.alignItemWithTriggerActive,
              REASONS.none,
            );
          }
        }
      }
    }

    this.syncHighlight();

    // Filtering unmounts options without removing them from the select: the value stays, and
    // `Select.Value` resolves its label from `items` rather than from a mounted option.
    if (isFilterable) {
      if (elementsChanged && this.#listElement) {
        this.handleScrollArrowVisibility(this.#listElement);
      }
      return;
    }

    // Removing the selected items resets the value. The first publish of a mount only
    // reports the items that are there.
    const itemsRemoved = hadRemoval || (elementsChanged && previousElements.length !== 0);
    if (itemsRemoved && itemValues.length > 0) {
      const eventDetails = createChangeEventDetails<SelectRootChangeEventReason>(REASONS.none);
      const hasItem = (itemValue: any) => findItemIndex(itemValues, itemValue, comparer) !== -1;

      if (!isMultiple && val != null && !hasItem(val)) {
        const initialSelectedValue = this.initialValue;
        const nextValue =
          initialSelectedValue != null && hasItem(initialSelectedValue)
            ? initialSelectedValue
            : null;
        this.setValue(nextValue, eventDetails);
      }

      if (isMultiple && Array.isArray(val)) {
        const nextValue = val.filter(hasItem);
        if (nextValue.length !== val.length) {
          this.setValue(nextValue, eventDetails);
        }
      }
    }

    if (elementsChanged && isOpen && this.alignItemWithTriggerActive) {
      this.setScrollArrowVisibility(false, false);
      if (this.#positionerElement) {
        this.#positionerElement.style.height = '';
      }
      if (this.#popupElement) {
        this.#popupElement.style.height = '';
      }
    }
  }

  clearPublishedItems(): void {
    this.#prevElements = [];
    this.#prevItemValues = [];
    this.#removedSinceReconcile = false;
  }

  registerItem(entry: SelectOptionEntry): () => void {
    this.#items.push(entry);
    this.#itemsDirty = true;
    untrack(() => {
      this.#itemsVersion += 1;
      this.#elementsVersion += 1;
    });
    this.#scheduleReconcile();

    return () => {
      this.#removedSinceReconcile = true;
      const idx = this.#items.indexOf(entry);
      if (idx !== -1) this.#items.splice(idx, 1);
      if (this.#highlight.current === entry.element) {
        this.#highlight.set(null);
        untrack(() => {
          this.#highlightedItemId = undefined;
        });
      }
      untrack(() => {
        this.#itemsVersion += 1;
        this.#elementsVersion += 1;
      });
      this.#scheduleReconcile();
    };
  }

  /**
   * Returns the `<Select.ItemText>` element of the selected item (derived from `selectionAnchor`
   * and the published item list), or of the first item when no value is selected.
   */
  getAlignmentTextElement(): HTMLElement | null {
    const items = this.getConnectedItems();
    if (items.length === 0) return null;
    const selectedIdx = this.getSelectedIndex();
    if (selectedIdx !== null) {
      const selected = items[selectedIdx];
      const textEl = selected?.getTextElement() ?? null;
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
    return findSelectionIndex(values, this.#selectionAnchor, this.getComparer(), this.multiple);
  }

  highlightIndex(
    index: number,
    focus = !this.filterable,
    scroll = focus,
    reason: SelectRootHighlightEventReason = REASONS.none,
    event?: Event,
  ): void {
    const items = this.getConnectedItems();
    const entry = items[index];
    if (entry && (this.filterable || !entry.isDisabled())) {
      this.setHighlightedElement(entry.element, focus, scroll, reason, event);
    }
  }

  setOpenHighlightFallback(target: 'first' | 'last' | null): void {
    this.#openHighlightFallback = target;
  }

  peekOpenHighlightFallback(): 'first' | 'last' | null {
    return this.#openHighlightFallback;
  }

  highlightSelectedOrFirst(focus = !this.filterable): void {
    this.pointerModality = false;
    const items = this.getConnectedItems();
    const fallback = this.#openHighlightFallback;
    this.#openHighlightFallback = null;
    if (items.length === 0) return;

    const isFilterable = this.filterable;
    const canNavigateFromSelected = !isFilterable || this.#navigateFromSelected;

    if (canNavigateFromSelected) {
      const selectedIdx = this.getSelectedIndex();
      if (selectedIdx !== null) {
        const selected = items[selectedIdx];
        if (selected && (isFilterable || !selected.isDisabled())) {
          // Do not scrollIntoView when aligned positioning owns scrollTop
          this.setHighlightedElement(
            selected.element,
            focus,
            !this.alignItemWithTriggerActive,
            REASONS.none,
          );
          return;
        }
      }
    }

    const candidates = isFilterable ? items : items.filter((e) => !e.isDisabled());
    if (candidates.length === 0) return;

    if (fallback || this.#keyboardOpen || (!isFilterable && this.openMethod === 'keyboard')) {
      const target = fallback === 'last' ? candidates[candidates.length - 1]! : candidates[0]!;
      this.setHighlightedElement(
        target.element,
        focus,
        !this.alignItemWithTriggerActive,
        REASONS.none,
      );
    }
  }

  moveHighlight(
    delta: 1 | -1 | 'first' | 'last',
    focus = !this.filterable,
    reason: SelectRootHighlightEventReason = REASONS.keyboard,
    event?: Event,
  ): void {
    this.pointerModality = false;
    const list = this.getConnectedItems();
    if (list.length === 0) return;
    if (delta === 'first') {
      this.setHighlightedElement(list[0]!.element, focus, true, reason, event);
      return;
    }
    if (delta === 'last') {
      this.setHighlightedElement(list[list.length - 1]!.element, focus, true, reason, event);
      return;
    }
    const current = this.#highlight.current;
    const currentIdx = current ? list.findIndex((i) => i.element === current) : -1;

    if (this.filterable) {
      let nextIdx: number | null;
      if (currentIdx === -1) {
        nextIdx = delta > 0 ? 0 : list.length - 1;
      } else if (this.allowEscape) {
        const candidate = currentIdx + delta;
        nextIdx = candidate < 0 || candidate >= list.length ? null : candidate;
      } else {
        nextIdx = (currentIdx + delta + list.length) % list.length;
      }
      if (nextIdx === null) {
        this.setHighlightedElement(null, false, false, reason, event);
      } else {
        this.setHighlightedElement(list[nextIdx]!.element, false, true, reason, event);
      }
      return;
    }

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
        this.setHighlightedElement(current, true, true, reason, event);
        return;
      }
      nextIdx = Math.max(0, Math.min(list.length - 1, currentIdx + delta));
    }
    this.setHighlightedElement(list[nextIdx]!.element, focus, true, reason, event);
  }

  clearAfterUnmount(): void {
    this.setHighlightedElement(null, false, false, REASONS.none);
    this.pointerModality = false;
    this.#isTyping = false;
    this.#openHighlightFallback = null;
    this.#previousOpenMethod = null;
    untrack(() => {
      this.#openMethod = null;
      this.#keyboardOpen = false;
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

    // Unified open-change rule (#6111): a controlled popup can hold a request the `open` prop
    // hasn't caught up with yet, so a close is dropped only when both are closed.
    if (!nextOpen && !this.open && !this.#requestedOpen) {
      return;
    }

    const shouldPreventUnmount = attachPreventUnmountOnClose(eventDetails);
    const details = eventDetails as SelectRootChangeEventDetails;

    this.#options.onOpenChange(nextOpen, details);
    if (details.isCanceled) {
      return;
    }

    this.#requestedOpen = nextOpen;

    const nativeEvent = details.event as Event | undefined;
    const nextInstantType = getPressPopupInstantType(nextOpen, details.reason, nativeEvent);
    const nextKeyboardOpen = nextOpen && isKeyboardOpen(details.reason, nativeEvent);

    untrack(() => {
      this.#instantType = nextInstantType;
      this.#keyboardOpen = nextKeyboardOpen;
      if (nextOpen) {
        this.#preventUnmountingOnClose = false;
      } else {
        this.#preventUnmountingOnClose = shouldPreventUnmount();
      }
    });

    this.floatingRootContext.dispatchOpenChange(nextOpen, details);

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
