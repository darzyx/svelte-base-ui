import { untrack } from 'svelte';
import { FloatingRootStore } from '../../floating/FloatingRootStore.svelte.js';
import { FloatingTreeStore } from '../../floating/FloatingTreeStore.js';
import type { TransitionStatus } from '../../internals/createTransitionStatus.svelte.js';
import { getFilter } from '../../internals/filter.js';
import { defaultItemEquality } from '../../internals/itemEquality.js';
import { stringifyAsLabel, stringifyAsValue } from '../../internals/serializeValue.js';
import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
import { REASONS } from '../../internals/reasons.js';
import { attachPreventUnmountOnClose } from '../../utils/popups/popupOpenState.js';
import { HighlightTracker } from '../../utils/highlightTracker.svelte.js';
import {
  isComboboxItemCollection,
  isGroupedItems,
  type ComboboxItemCollection,
} from '../items/createItems.js';
import type {
  ComboboxItemsSource,
  ComboboxRootChangeEventDetails,
  ComboboxRootChangeEventReason,
} from '../types.js';

export interface ComboboxOptionEntry {
  id: string;
  element: HTMLElement;
  getValue: () => any;
  getLabel: () => string;
  isDisabled: () => boolean;
}

export interface ComboboxStoreOptions {
  items: () => ComboboxItemsSource<any> | undefined;
  filteredItems: () => ComboboxItemsSource<any> | undefined;
  filter: () =>
    | ((itemValue: any, query: string, itemToString?: (item: any) => string) => boolean)
    | null
    | undefined;
  value: () => any;
  inputValue: () => string;
  open: () => boolean;
  mounted: () => boolean;
  transitionStatus: () => TransitionStatus;
  multiple: () => boolean;
  freeSolo: () => boolean;
  ariaAutoCompleteMode?: () => 'list' | 'both' | 'inline' | 'none';
  loopFocus?: () => boolean;
  inline: () => boolean;
  autoHighlight: () => boolean;
  highlightItemOnHover: () => boolean;
  openOnInputClick: () => boolean;
  isItemEqualToValue: () => ((a: any, b: any) => boolean) | undefined;
  itemToStringLabel: () => ((v: any) => string) | undefined;
  itemToStringValue: () => ((v: any) => string) | undefined;
  disabled: () => boolean;
  readOnly: () => boolean;
  required: () => boolean;
  modal: () => boolean;
  limit: () => number;
  floatingId: () => string;
  inputId: () => string;
  name: () => string | undefined;
  onValueChange: (
    value: any,
    eventDetails: ReturnType<typeof createChangeEventDetails<ComboboxRootChangeEventReason>>,
  ) => void;
  commitValue: (value: any) => boolean;
  onInputValueChange: (
    inputValue: string,
    eventDetails: ReturnType<typeof createChangeEventDetails<ComboboxRootChangeEventReason>>,
  ) => void;
  commitInputValue: (inputValue: string) => boolean;
  onOpenChange: (open: boolean, eventDetails: ComboboxRootChangeEventDetails) => void;
  commitOpen: (open: boolean) => void;
  onOpenChangeComplete?: (open: boolean) => void;
  onForceUnmount: () => void;
}

export class ComboboxStore {
  readonly floatingRootContext: FloatingRootStore;
  readonly floatingTreeRoot = new FloatingTreeStore();
  readonly onOpenChangeComplete?: ((open: boolean) => void) | undefined;

  #options: ComboboxStoreOptions;
  #inputElement = $state.raw<HTMLInputElement | null>(null);
  #inputGroupElement = $state.raw<HTMLElement | null>(null);
  #triggerElement = $state.raw<HTMLElement | null>(null);
  #clearElement = $state.raw<HTMLElement | null>(null);
  #popupElement = $state.raw<HTMLElement | null>(null);
  #positionerElement = $state.raw<HTMLElement | null>(null);
  #chipsElement = $state.raw<HTMLElement | null>(null);
  #labelId = $state<string | undefined>(undefined);
  #preventUnmountingOnClose = $state(false);
  #floatingInteractionProps = $state.raw<Record<string, any>>({});

  // O(1) highlight state keyed by element identity
  #items: ComboboxOptionEntry[] = [];
  #itemsDirty = false;
  #mountedItemCount = $state(0);
  #highlight = new HighlightTracker();
  #highlightedId = $state<string | undefined>(undefined);
  #hasEditedInput = $state(false);
  #inlineInputValue = $state('');

  readonly #defaultFilter = getFilter();

  constructor(options: ComboboxStoreOptions) {
    this.#options = options;
    this.onOpenChangeComplete = options.onOpenChangeComplete;

    this.floatingRootContext = new FloatingRootStore({
      open: options.open,
      transitionStatus: options.transitionStatus,
      floatingId: options.floatingId,
      nested: false,
      syncOnly: true,
      onOpenChange: (nextOpen, details) => {
        this.setOpen(nextOpen, details as ComboboxRootChangeEventDetails);
      },
    });
  }

  get value(): any {
    return this.#options.value();
  }

  get inputValue(): string {
    return this.#options.inputValue();
  }

  get autoComplete(): 'list' | 'both' | 'inline' | 'none' {
    return this.#options.ariaAutoCompleteMode?.() ?? 'list';
  }

  get loopFocus(): boolean {
    return this.#options.loopFocus?.() ?? true;
  }

  get enableInlineCompletion(): boolean {
    return (this.autoComplete === 'inline' || this.autoComplete === 'both') && !this.readOnly;
  }

  get displayInputValue(): string {
    if (this.enableInlineCompletion && this.#inlineInputValue !== '') {
      return this.#inlineInputValue;
    }
    return this.inputValue;
  }

  clearInlineInputValue(): void {
    untrack(() => {
      this.#inlineInputValue = '';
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

  get multiple(): boolean {
    return this.#options.multiple();
  }

  get freeSolo(): boolean {
    return this.#options.freeSolo();
  }

  get inline(): boolean {
    return this.#options.inline();
  }

  get autoHighlight(): boolean {
    return this.#options.autoHighlight();
  }

  get highlightItemOnHover(): boolean {
    return this.#options.highlightItemOnHover();
  }

  get openOnInputClick(): boolean {
    return this.#options.openOnInputClick();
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

  get floatingId(): string {
    return this.#options.floatingId();
  }

  get inputId(): string {
    return this.#options.inputId();
  }

  get name(): string | undefined {
    return this.#options.name();
  }

  get inputElement(): HTMLInputElement | null {
    return this.#inputElement;
  }

  setInputElement(el: HTMLInputElement | null): void {
    untrack(() => {
      this.#inputElement = el;
      this.#syncAnchor();
    });
  }

  get inputGroupElement(): HTMLElement | null {
    return this.#inputGroupElement;
  }

  setInputGroupElement(el: HTMLElement | null): void {
    untrack(() => {
      this.#inputGroupElement = el;
      this.#syncAnchor();
    });
  }

  get triggerElement(): HTMLElement | null {
    return this.#triggerElement;
  }

  setTriggerElement(el: HTMLElement | null): void {
    untrack(() => {
      this.#triggerElement = el;
      this.#syncAnchor();
    });
  }

  get clearElement(): HTMLElement | null {
    return this.#clearElement;
  }

  setClearElement(el: HTMLElement | null): void {
    untrack(() => {
      this.#clearElement = el;
    });
  }

  get chipsElement(): HTMLElement | null {
    return this.#chipsElement;
  }

  setChipsElement(el: HTMLElement | null): void {
    untrack(() => {
      this.#chipsElement = el;
      this.#syncAnchor();
    });
  }

  get anchorElement(): HTMLElement | null {
    return this.#chipsElement ?? this.#inputGroupElement ?? this.#inputElement ?? this.#triggerElement;
  }

  #syncAnchor(): void {
    this.floatingRootContext.setDomReferenceElement(this.anchorElement);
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

  get labelId(): string | undefined {
    return this.#labelId;
  }

  setLabelId(id: string | undefined): void {
    untrack(() => {
      this.#labelId = id;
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

  get highlightedId(): string | undefined {
    return this.#highlightedId;
  }

  get itemCollection(): ComboboxItemCollection<any, any> | null {
    const src = this.#options.items();
    return isComboboxItemCollection(src) ? src : null;
  }

  get rawItems(): readonly any[] | undefined {
    const src = this.#options.items();
    if (!src) return undefined;
    return isComboboxItemCollection(src) ? src.data : src;
  }

  get filteredItems(): readonly any[] {
    const explicit = this.#options.filteredItems();
    if (explicit !== undefined) {
      return isComboboxItemCollection(explicit) ? (explicit.data ?? []) : explicit;
    }

    const raw = this.rawItems;
    if (!raw) return [];

    const query = this.inputValue;
    const filterProp = this.#options.filter();
    const limit = this.#options.limit();

    // In single-select Combobox, reopening with the selected item's label shows all options until edited
    const skipFilterForSelectedLabel =
      !this.freeSolo &&
      !this.multiple &&
      !this.#hasEditedInput &&
      this.value != null &&
      query === this.getItemLabel(this.value);

    if (filterProp === null || !query || skipFilterForSelectedLabel) {
      if (limit > 0 && !isGroupedItems(raw)) {
        return raw.slice(0, limit);
      }
      return raw;
    }

    const itemToStr = (item: any) => this.getItemLabel(item);
    const matcher =
      filterProp ??
      ((item: any, q: string) => this.#defaultFilter.contains(item, q, itemToStr));

    if (isGroupedItems(raw)) {
      const groups: any[] = [];
      let total = 0;
      for (const group of raw) {
        const matched = group.items.filter((it: any) => matcher(it, query, itemToStr));
        if (matched.length > 0) {
          const slice = limit > 0 ? matched.slice(0, Math.max(0, limit - total)) : matched;
          if (slice.length > 0) {
            groups.push({ ...group, items: slice });
            total += slice.length;
          }
          if (limit > 0 && total >= limit) break;
        }
      }
      return groups;
    }

    const matched: any[] = [];
    for (const item of raw) {
      if (matcher(item, query, itemToStr)) {
        matched.push(item);
        if (limit > 0 && matched.length >= limit) break;
      }
    }
    return matched;
  }

  get isEmpty(): boolean {
    const raw = this.rawItems;
    if (raw !== undefined || this.#options.filteredItems() !== undefined) {
      return this.filteredItems.length === 0;
    }
    return this.#mountedItemCount === 0;
  }

  isEqual(a: any, b: any): boolean {
    const cmp = this.#options.isItemEqualToValue();
    return cmp ? cmp(a, b) : defaultItemEquality(a, b);
  }

  getItemLabel(item: any): string {
    const col = this.itemCollection;
    if (col) {
      if (item != null && typeof item === 'object') {
        try {
          return col.itemLabel(item);
        } catch {
          // fall through to value label lookup
        }
      }
      return col.label(item, (a, b) => this.isEqual(a, b), this.#options.itemToStringLabel());
    }
    return stringifyAsLabel(item, this.#options.itemToStringLabel());
  }

  getItemValue(item: any): any {
    const col = this.itemCollection;
    if (col && item != null && typeof item === 'object') {
      return col.value(item);
    }
    return item;
  }

  getSerializedValue(val: any): string {
    return stringifyAsValue(val, this.#options.itemToStringValue());
  }

  isSelected(itemValue: any): boolean {
    if (this.freeSolo) {
      return this.getItemLabel(itemValue) === this.inputValue;
    }
    const val = this.value;
    if (this.multiple) {
      if (!Array.isArray(val)) return false;
      return val.some((v) => this.isEqual(itemValue, v));
    }
    if (val === null || val === undefined) return false;
    return this.isEqual(itemValue, val);
  }

  hasValue(): boolean {
    if (this.freeSolo) {
      return this.inputValue.length > 0;
    }
    if (this.multiple) {
      return (Array.isArray(this.value) && this.value.length > 0) || this.inputValue.length > 0;
    }
    return (this.value !== null && this.value !== undefined && this.value !== '') || this.inputValue.length > 0;
  }

  setInputValue(
    next: string,
    reason: ComboboxRootChangeEventReason = REASONS.inputChange,
    event?: Event,
  ): boolean {
    this.clearInlineInputValue();
    const details = createChangeEventDetails<ComboboxRootChangeEventReason>(
      reason,
      event as MouseEvent | PointerEvent | KeyboardEvent | undefined,
    );
    this.#options.onInputValueChange(next, details);
    if (details.isCanceled) {
      return false;
    }

    if (this.freeSolo) {
      const valDetails = createChangeEventDetails<ComboboxRootChangeEventReason>(
        reason,
        event as MouseEvent | PointerEvent | KeyboardEvent | undefined,
      );
      this.#options.onValueChange(next, valDetails);
      if (valDetails.isCanceled) {
        return false;
      }
      if (reason === REASONS.inputChange) {
        untrack(() => {
          this.#hasEditedInput = true;
        });
      }
      const valueAccepted = this.#options.commitValue(next);
      if (!valueAccepted) {
        return false;
      }
      this.#options.commitInputValue(next);
      return true;
    }

    if (reason === REASONS.inputChange) {
      untrack(() => {
        this.#hasEditedInput = true;
      });
    }
    const inputAccepted = this.#options.commitInputValue(next);
    if (!inputAccepted) {
      return false;
    }
    if (
      !this.multiple &&
      next === '' &&
      (reason === REASONS.inputChange || reason === REASONS.inputClear) &&
      this.value !== null &&
      this.value !== undefined
    ) {
      const clearDetails = createChangeEventDetails<ComboboxRootChangeEventReason>(
        reason,
        event as MouseEvent | PointerEvent | KeyboardEvent | undefined,
      );
      this.#options.onValueChange(null, clearDetails);
      if (!clearDetails.isCanceled) {
        this.#options.commitValue(null);
      }
    }
    return true;
  }

  syncInputToSelectedValue(
    reason: ComboboxRootChangeEventReason = REASONS.none,
    event?: Event,
  ): void {
    if (this.freeSolo) return;
    const targetText = this.multiple
      ? ''
      : this.value != null
        ? this.getItemLabel(this.value)
        : '';
    untrack(() => {
      this.#hasEditedInput = false;
    });
    if (this.inputValue !== targetText) {
      this.setInputValue(targetText, reason, event);
    }
  }

  selectItem(itemValue: any, event?: Event): void {
    if (this.disabled || this.readOnly) return;
    this.clearInlineInputValue();

    if (this.freeSolo) {
      const label = this.getItemLabel(itemValue);
      this.setInputValue(label, REASONS.itemPress, event);
      this.setOpen(
        false,
        createChangeEventDetails(
          REASONS.itemPress,
          event as MouseEvent | PointerEvent | KeyboardEvent | undefined,
        ),
      );
      return;
    }

    let nextValue: any;
    if (this.multiple) {
      const current = Array.isArray(this.value) ? this.value : [];
      const exists = current.some((v) => this.isEqual(itemValue, v));
      nextValue = exists
        ? current.filter((v) => !this.isEqual(itemValue, v))
        : [...current, itemValue];
    } else {
      nextValue = itemValue;
    }

    const details = createChangeEventDetails<ComboboxRootChangeEventReason>(
      REASONS.itemPress,
      event as MouseEvent | PointerEvent | KeyboardEvent | undefined,
    );
    this.#options.onValueChange(nextValue, details);
    if (!details.isCanceled) {
      const accepted = this.#options.commitValue(nextValue);
      untrack(() => {
        this.#hasEditedInput = false;
      });
      if (accepted) {
        if (this.multiple) {
          this.setInputValue('', REASONS.itemPress, event);
        } else {
          this.setInputValue(this.getItemLabel(itemValue), REASONS.itemPress, event);
        }
      } else {
        this.syncInputToSelectedValue(REASONS.none, event);
      }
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

  removeChipValue(chipValue: any, event?: Event): void {
    if (this.disabled || this.readOnly || !this.multiple) return;
    const current = Array.isArray(this.value) ? this.value : [];
    const nextValue = current.filter((v) => !this.isEqual(chipValue, v));
    const details = createChangeEventDetails<ComboboxRootChangeEventReason>(
      REASONS.chipRemovePress,
      event as MouseEvent | PointerEvent | KeyboardEvent | undefined,
    );
    this.#options.onValueChange(nextValue, details);
    if (!details.isCanceled) {
      this.#options.commitValue(nextValue);
    }
  }

  removeChipAtIndex(
    index: number,
    event?: Event,
    reason: ComboboxRootChangeEventReason = REASONS.chipRemovePress,
  ): void {
    if (this.disabled || this.readOnly || !this.multiple) return;
    const current = Array.isArray(this.value) ? this.value : [];
    if (index < 0 || index >= current.length) return;
    const nextValue = current.filter((_, i) => i !== index);
    const details = createChangeEventDetails<ComboboxRootChangeEventReason>(
      reason,
      event as MouseEvent | PointerEvent | KeyboardEvent | undefined,
    );
    this.#options.onValueChange(nextValue, details);
    if (!details.isCanceled) {
      this.#options.commitValue(nextValue);
    }
  }

  clear(event?: Event): void {
    if (this.disabled || this.readOnly) return;
    const nextValue = this.freeSolo ? '' : this.multiple ? [] : null;
    const details = createChangeEventDetails<ComboboxRootChangeEventReason>(
      REASONS.clearPress,
      event as MouseEvent | PointerEvent | KeyboardEvent | undefined,
    );
    this.#options.onValueChange(nextValue, details);
    if (!details.isCanceled) {
      this.#options.commitValue(nextValue);
    }
    this.setInputValue('', REASONS.clearPress, event);
    this.#inputElement?.focus();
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

  registerItem(entry: ComboboxOptionEntry): () => void {
    this.#items.push(entry);
    this.#itemsDirty = true;
    untrack(() => {
      this.#mountedItemCount = this.#items.length;
    });

    return () => {
      const idx = this.#items.indexOf(entry);
      if (idx !== -1) this.#items.splice(idx, 1);
      untrack(() => {
        this.#mountedItemCount = this.#items.length;
        if (this.#highlight.current === entry.element) {
          this.#highlight.set(null);
          this.#highlightedId = undefined;
        }
      });
    };
  }

  getEnabledItems(): ComboboxOptionEntry[] {
    this.#ensureSorted();
    return this.#items.filter((i) => !i.isDisabled() && i.element.isConnected);
  }

  setHighlightedEntry(
    entry: ComboboxOptionEntry | null,
    reason: 'keyboard' | 'pointer' | 'none' = 'keyboard',
  ): void {
    this.#highlight.set(entry?.element ?? null);
    untrack(() => {
      this.#highlightedId = entry?.id;
      if (this.enableInlineCompletion && reason !== 'pointer') {
        this.#inlineInputValue = entry ? entry.getLabel() : '';
      }
    });
    if (entry?.element) {
      entry.element.scrollIntoView?.({ block: 'nearest' });
    }
  }

  highlightSelectedOr(fallback: 'first' | 'last'): void {
    const enabled = this.getEnabledItems();
    if (enabled.length === 0) {
      this.setHighlightedEntry(null, 'keyboard');
      return;
    }
    const selected = enabled.find((e) => this.isSelected(e.getValue()));
    if (selected) {
      this.setHighlightedEntry(selected, 'keyboard');
      return;
    }
    this.setHighlightedEntry(
      fallback === 'first' ? enabled[0]! : enabled[enabled.length - 1]!,
      'keyboard',
    );
  }

  moveHighlight(delta: 1 | -1 | 'first' | 'last'): void {
    const enabled = this.getEnabledItems();
    if (enabled.length === 0) {
      this.setHighlightedEntry(null, 'keyboard');
      return;
    }
    if (delta === 'first') {
      this.setHighlightedEntry(enabled[0]!, 'keyboard');
      return;
    }
    if (delta === 'last') {
      this.setHighlightedEntry(enabled[enabled.length - 1]!, 'keyboard');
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
      const rawNext = currentIdx + delta;
      if (rawNext < 0 || rawNext >= enabled.length) {
        if (!this.loopFocus) {
          return;
        }
        // Match upstream AriaCombobox `allowEscape: loopFocus && !autoHighlight`:
        // moving past first/last item clears highlight back to the input before wrapping on next press.
        if (!this.autoHighlight) {
          this.setHighlightedEntry(null, 'keyboard');
          return;
        }
        nextIdx = (rawNext + enabled.length) % enabled.length;
      } else {
        nextIdx = rawNext;
      }
    }
    this.setHighlightedEntry(enabled[nextIdx]!, 'keyboard');
  }

  selectHighlighted(event?: Event): boolean {
    const current = this.#highlight.current;
    if (!current) return false;
    const entry = this.#items.find((i) => i.element === current);
    if (!entry || entry.isDisabled()) return false;
    this.selectItem(entry.getValue(), event);
    return true;
  }

  clearAfterUnmount(): void {
    this.#highlight.set(null);
    untrack(() => {
      this.#highlightedId = undefined;
      this.#inlineInputValue = '';
      this.#preventUnmountingOnClose = false;
    });
  }

  setOpen = (
    nextOpen: boolean,
    eventDetails: Omit<ComboboxRootChangeEventDetails, 'preventUnmountOnClose'> & {
      preventUnmountOnClose?: () => void;
    },
  ): void => {
    if (nextOpen && this.disabled) {
      return;
    }

    const shouldPreventUnmount = attachPreventUnmountOnClose(eventDetails);
    const details = eventDetails as ComboboxRootChangeEventDetails;

    this.#options.onOpenChange(nextOpen, details);
    if (details.isCanceled) {
      return;
    }

    this.floatingRootContext.dispatchOpenChange(nextOpen, details);

    if (nextOpen) {
      this.#preventUnmountingOnClose = false;
    } else {
      this.clearInlineInputValue();
      if (shouldPreventUnmount()) {
        this.#preventUnmountingOnClose = true;
      }
      if (!this.freeSolo && details.reason !== REASONS.itemPress) {
        this.syncInputToSelectedValue(details.reason, details.event);
      }
    }

    this.#options.commitOpen(nextOpen);
  };

  forceUnmount(): void {
    this.#options.onForceUnmount();
  }
}
