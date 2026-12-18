import { untrack } from 'svelte';
import { getOverflowAncestors, isHTMLElement } from '@floating-ui/utils/dom';
import { FloatingRootStore } from '../../floating/FloatingRootStore.svelte.js';
import { FloatingTreeStore } from '../../floating/FloatingTreeStore.js';
import { contains } from '../../floating/index.js';
import type { Side } from '../../internals/createAnchorPositioning.svelte.js';
import type { TransitionStatus } from '../../internals/createTransitionStatus.svelte.js';
import { getFilter, type Filter } from '../../internals/filter.js';
import { defaultItemEquality } from '../../internals/itemEquality.js';
import { stringifyAsLabel, stringifyAsValue } from '../../internals/serializeValue.js';
import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
import { REASONS } from '../../internals/reasons.js';
import {
  attachPreventUnmountOnClose,
  getPressPopupInstantType,
} from '../../utils/popups/popupOpenState.js';
import { HighlightTracker } from '../../utils/highlightTracker.svelte.js';
import {
  findCollectionItem,
  flattenLeafItems,
  isComboboxItemCollection,
  isGroupedItems,
  type ComboboxItemCollection,
} from '../items/createItems.js';
import {
  getComboboxPopupId,
  matchesSelectedLabel,
  type FilterItemToString,
} from '../root/utils/index.js';
import type {
  ComboboxHighlightEventDetails,
  ComboboxInstantType,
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
  getIndex?: () => number | undefined;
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
  hasInputValue?: () => boolean;
  open: () => boolean;
  mounted: () => boolean;
  transitionStatus: () => TransitionStatus;
  multiple: () => boolean;
  freeSolo: () => boolean;
  ariaAutoCompleteMode?: () => 'list' | 'both' | 'inline' | 'none';
  loopFocus?: () => boolean;
  inline: () => boolean;
  grid?: () => boolean;
  virtualized?: () => boolean;
  locale?: () => Intl.LocalesArgument | undefined;
  autoHighlight: () => boolean | 'always';
  keepHighlight?: () => boolean;
  highlightItemOnHover: () => boolean;
  openOnInputClick: () => boolean;
  fillInputOnItemPress?: () => boolean;
  isItemEqualToValue: () => ((a: any, b: any) => boolean) | undefined;
  itemToStringLabel: () => ((v: any) => string) | undefined;
  itemToStringValue: () => ((v: any) => string) | undefined;
  disabled: () => boolean;
  readOnly: () => boolean;
  required: () => boolean;
  modal: () => boolean;
  limit: () => number;
  floatingId: () => string;
  rootId: () => string;
  inputId: () => string;
  name: () => string | undefined;
  form?: () => string | undefined;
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
  onItemHighlighted?: (itemValue: any, eventDetails: ComboboxHighlightEventDetails) => void;
  onForceUnmount: () => void;
}

export class ComboboxStore {
  readonly floatingRootContext: FloatingRootStore;
  readonly floatingTreeRoot = new FloatingTreeStore();
  readonly onOpenChangeComplete?: ((open: boolean) => void) | undefined;

  #options: ComboboxStoreOptions;
  #inputElement = $state.raw<HTMLInputElement | null>(null);
  #hiddenInputElement = $state.raw<HTMLInputElement | null>(null);
  #inputInsidePopup = $state(true);
  #hydrated = $state(false);
  #inputGroupElement = $state.raw<HTMLElement | null>(null);
  #triggerElement = $state.raw<HTMLElement | null>(null);
  #clearElement = $state.raw<HTMLElement | null>(null);
  #popupElement = $state.raw<HTMLElement | null>(null);
  #positionerElement = $state.raw<HTMLElement | null>(null);
  #listElement = $state.raw<HTMLElement | null>(null);
  #startDismissElement = $state.raw<HTMLElement | null>(null);
  #endDismissElement = $state.raw<HTMLElement | null>(null);
  #popupIdOverride = $state<string | undefined>(undefined);
  #chipsElement = $state.raw<HTMLElement | null>(null);
  #popupSide = $state<Side>('bottom');
  #labelId = $state<string | undefined>(undefined);
  #preventUnmountingOnClose = $state(false);
  #floatingInteractionProps = $state.raw<Record<string, any>>({});
  #referenceInteractionProps = $state.raw<Record<string, any>>({});
  #emptyPresent = $state(false);
  #forceMounted = $state(false);
  #openMethod = $state<'mouse' | 'touch' | 'pen' | 'keyboard' | null>(null);
  #instantType = $state<ComboboxInstantType>(undefined);
  #closeQuery = $state<string | null>(null);
  #hadInputClear = false;
  pendingQueryHighlight: {
    hasQuery: boolean;
    selection?: boolean | undefined;
    toggledValue?: any;
  } | null = null;

  // Drag-selection & event attribution state
  selectionEvent: Event | null = null;
  pointerModality = false;
  pointerDownItemElement: HTMLElement | null = null;
  dragSelectFromTrigger = false;
  pendingFocusInputOnOpen = false;

  // O(1) highlight state keyed by element identity
  #items: ComboboxOptionEntry[] = [];
  #itemsDirty = false;
  #mountedItemCount = $state(0);
  #itemsVersion = $state(0);
  #listElements: Array<HTMLElement | null> = [];
  #lastKnownItems: Array<{ value: any; label: string; index?: number }> = [];
  #highlight = new HighlightTracker();
  #highlightedId = $state<string | undefined>(undefined);
  #activeIndex = $state<number | null>(null);
  #selectedIndex = $state<number | null>(null);
  #pendingVirtualizedIndex: number | null = null;
  #lastEmittedIndex = -1;
  #lastEmittedValue: any = undefined;
  #hasEditedInput = $state(false);
  #inlineInputValue = $state('');
  #hasHighlightFromPointer = false;
  #lastHighlight: {
    value: any;
    index: number;
    query: string | null;
    pointer: boolean;
  } = {
    value: undefined,
    index: -1,
    query: null,
    pointer: false,
  };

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

  get collatorFilter(): Filter {
    const locale = this.#options.locale?.();
    return getFilter(locale !== undefined ? { locale } : undefined);
  }

  get value(): any {
    return this.#options.value();
  }

  get inputValue(): string {
    return this.#options.inputValue();
  }

  get hasInputValue(): boolean {
    return this.#options.hasInputValue?.() ?? false;
  }

  get autoComplete(): 'list' | 'both' | 'inline' | 'none' {
    return this.#options.ariaAutoCompleteMode?.() ?? 'list';
  }

  get loopFocus(): boolean {
    return this.#options.loopFocus?.() ?? true;
  }

  get grid(): boolean {
    return this.#options.grid?.() ?? false;
  }

  get virtualized(): boolean {
    return this.#options.virtualized?.() ?? false;
  }

  get keepHighlight(): boolean {
    return this.#options.keepHighlight?.() ?? false;
  }

  get fillInputOnItemPress(): boolean {
    return this.#options.fillInputOnItemPress?.() ?? true;
  }

  get locale(): Intl.LocalesArgument | undefined {
    return this.#options.locale?.();
  }

  get form(): string | undefined {
    return this.#options.form?.();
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
      if (this.#inlineInputValue !== '') {
        this.#inlineInputValue = '';
      }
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
    return Boolean(this.#options.autoHighlight());
  }

  get autoHighlightMode(): boolean | 'always' {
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

  get rootId(): string {
    return this.#options.rootId();
  }

  get defaultPopupId(): string | undefined {
    return this.#inputInsidePopup ? getComboboxPopupId(this.rootId) : undefined;
  }

  get popupId(): string | undefined {
    return this.#popupIdOverride ?? this.defaultPopupId;
  }

  setPopupId(id: string | undefined): void {
    untrack(() => {
      this.#popupIdOverride = id;
    });
  }

  get listId(): string {
    return this.#listElement?.id || this.floatingId;
  }

  get listElement(): HTMLElement | null {
    return this.#listElement;
  }

  setListElement(el: HTMLElement | null): void {
    untrack(() => {
      this.#listElement = el;
    });
  }

  get startDismissElement(): HTMLElement | null {
    return this.#startDismissElement;
  }

  setStartDismissElement(el: HTMLElement | null): void {
    untrack(() => {
      this.#startDismissElement = el;
    });
  }

  get endDismissElement(): HTMLElement | null {
    return this.#endDismissElement;
  }

  setEndDismissElement(el: HTMLElement | null): void {
    untrack(() => {
      this.#endDismissElement = el;
    });
  }

  get activeIndex(): number | null {
    return this.#activeIndex;
  }

  get selectedIndex(): number | null {
    return this.#selectedIndex;
  }

  get mountedItemCount(): number {
    return this.#mountedItemCount;
  }

  get itemsVersion(): number {
    return this.#itemsVersion;
  }

  get closeQuery(): string | null {
    return this.#closeQuery;
  }

  syncSelectedIndex(allowClearWhenUnmounted = true): void {
    if (this.freeSolo) {
      untrack(() => {
        this.#selectedIndex = null;
      });
      return;
    }
    const registry: readonly any[] =
      this.rawItems !== undefined
        ? this.flatFilteredValues
        : this.getConnectedItems().map((e) => e.getValue());
    if (this.rawItems === undefined && registry.length === 0 && !allowClearWhenUnmounted) {
      return;
    }
    let next: number | null = null;
    for (let i = 0; i < registry.length; i += 1) {
      if (this.isSelected(registry[i])) {
        next = i;
        break;
      }
    }
    untrack(() => {
      this.#selectedIndex = next;
    });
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

  get hiddenInputElement(): HTMLInputElement | null {
    return this.#hiddenInputElement;
  }

  setHiddenInputElement(el: HTMLInputElement | null): void {
    untrack(() => {
      this.#hiddenInputElement = el;
    });
  }

  get inputInsidePopup(): boolean {
    return this.#inputInsidePopup;
  }

  get inputOwnsFormValue(): boolean {
    return (
      this.#options.freeSolo() &&
      (this.#options.inline() || !this.#hydrated || !this.#inputInsidePopup)
    );
  }

  markHydrated(): void {
    untrack(() => {
      this.#hydrated = true;
    });
  }

  setInputInsidePopup(value: boolean): void {
    untrack(() => {
      this.#inputInsidePopup = value;
      this.#syncAnchor();
    });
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
    return this.#inputInsidePopup
      ? this.#triggerElement
      : (this.#chipsElement ??
          this.#inputGroupElement ??
          this.#inputElement ??
          this.#triggerElement);
  }

  get domReferenceElement(): HTMLElement | null {
    return this.#inputInsidePopup
      ? this.#triggerElement
      : (this.#inputElement ?? this.#triggerElement);
  }

  #syncAnchor(): void {
    this.floatingRootContext.setDomReferenceElement(this.domReferenceElement);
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

  get popupSide(): Side {
    return this.#popupSide;
  }

  setPopupSide(side: Side): void {
    untrack(() => {
      this.#popupSide = side;
    });
  }

  get openMethod(): 'mouse' | 'touch' | 'pen' | 'keyboard' | null {
    return this.#openMethod;
  }

  setOpenMethod(method: 'mouse' | 'touch' | 'pen' | 'keyboard' | null): void {
    untrack(() => {
      this.#openMethod = method;
    });
  }

  get instantType(): ComboboxInstantType {
    return this.#instantType;
  }

  setInstantType(val: ComboboxInstantType): void {
    if (this.#instantType !== val) {
      untrack(() => {
        this.#instantType = val;
      });
    }
  }

  get emptyPresent(): boolean {
    return this.#emptyPresent;
  }

  setEmptyPresent(val: boolean): void {
    untrack(() => {
      this.#emptyPresent = val;
    });
  }

  get forceMounted(): boolean {
    return this.#forceMounted;
  }

  forceMount(force = false): void {
    if (force || this.rawItems === undefined) {
      untrack(() => {
        this.#forceMounted = true;
      });
    }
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

  get referenceInteractionProps(): Record<string, any> {
    return this.#referenceInteractionProps;
  }

  setReferenceInteractionProps(props: Record<string, any>): void {
    untrack(() => {
      this.#referenceInteractionProps = props;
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

  get hasEditedInput(): boolean {
    return this.#hasEditedInput;
  }

  setHasEditedInput(val: boolean): void {
    untrack(() => {
      this.#hasEditedInput = val;
    });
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

  get rawFilteredItems(): readonly any[] | undefined {
    const explicit = this.#options.filteredItems();
    if (explicit === undefined) return undefined;
    return isComboboxItemCollection(explicit) ? explicit.data : explicit;
  }

  #findInExternalWindow(itemValue: any): any {
    const col = this.itemCollection;
    const ext = this.rawFilteredItems;
    if (!col || !ext) return undefined;
    const flat = flattenLeafItems(ext);
    const map = new Map<any, any>();
    for (const item of flat) {
      if (item == null) continue;
      const v = col.value(item);
      if (!map.has(v)) {
        map.set(v, item);
      }
    }
    return findCollectionItem(map, itemValue, (a, b) => this.isEqual(a, b));
  }

  get filteredItems(): readonly any[] {
    const explicit = this.rawFilteredItems;
    const raw = this.rawItems;
    const query =
      !this.open && this.#closeQuery !== null ? this.#closeQuery : this.inputValue.trim();
    const filterProp = this.#options.filter();
    const limit = this.#options.limit();
    const col = this.itemCollection;
    const collator = this.collatorFilter;

    const single = !this.freeSolo && !this.multiple;
    const selectedLabel = single && this.value != null ? this.getItemLabel(this.value) : '';

    const shouldBypassFiltering =
      single &&
      !this.#hasEditedInput &&
      query !== '' &&
      matchesSelectedLabel(collator, selectedLabel, query);

    const shouldIgnoreExternalFiltering =
      raw !== undefined &&
      explicit !== undefined &&
      shouldBypassFiltering &&
      (!col || col.hasValue(this.value, (a, b) => this.isEqual(a, b)));

    if (explicit !== undefined && !shouldIgnoreExternalFiltering) {
      return explicit;
    }

    if (!raw) return [];

    const effectiveQuery = shouldBypassFiltering ? '' : query;

    if (filterProp === null || effectiveQuery === '') {
      if (isGroupedItems(raw)) {
        if (limit > -1) {
          const groups: any[] = [];
          let total = 0;
          for (const group of raw) {
            if (total >= limit) break;
            const remaining = limit - total;
            const slice = group.items.slice(0, remaining);
            if (slice.length > 0) {
              groups.push({ ...group, items: slice });
              total += slice.length;
            }
          }
          return groups;
        }
        return raw;
      }
      if (limit > -1) {
        return raw.slice(0, limit);
      }
      return raw;
    }

    const filterItemToString: FilterItemToString | undefined = col
      ? Object.assign((item: any) => col.itemLabel(item), {
          selected: (val: any) => this.getItemLabel(val),
        })
      : this.#options.itemToStringLabel();

    const matcher =
      filterProp ??
      ((item: any, q: string) => {
        if (item == null) return false;
        return collator.contains(item, q, filterItemToString);
      });

    if (isGroupedItems(raw)) {
      const groups: any[] = [];
      let total = 0;
      for (const group of raw) {
        if (limit > -1 && total >= limit) break;
        const remaining = limit > -1 ? limit - total : Infinity;
        const matched: any[] = [];
        for (const it of group.items) {
          if (matched.length >= remaining) break;
          if (it != null && matcher(it, effectiveQuery, filterItemToString)) {
            matched.push(it);
          }
        }
        if (matched.length > 0) {
          groups.push({ ...group, items: matched });
          total += matched.length;
        }
      }
      return groups;
    }

    const matched: any[] = [];
    for (const item of raw) {
      if (limit > -1 && matched.length >= limit) break;
      if (item != null && matcher(item, effectiveQuery, filterItemToString)) {
        matched.push(item);
      }
    }
    return matched;
  }

  get flatFilteredValues(): any[] {
    const col = this.itemCollection;
    const flat = flattenLeafItems(this.filteredItems);
    if (col) {
      return flat.map((item) => (item == null ? item : col.value(item)));
    }
    return flat;
  }

  get isEmpty(): boolean {
    const raw = this.rawItems;
    if (raw !== undefined || this.rawFilteredItems !== undefined) {
      return this.filteredItems.length === 0;
    }
    return this.#mountedItemCount === 0;
  }

  get isListEmpty(): boolean {
    const raw = this.rawItems;
    if (raw !== undefined || this.rawFilteredItems !== undefined) {
      return this.filteredItems.length === 0;
    }
    return this.mounted && this.#mountedItemCount === 0;
  }

  isEqual(a: any, b: any): boolean {
    if (a == null || b == null) {
      return Object.is(a, b);
    }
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
      if (item === null || item === undefined) {
        return '';
      }
      const fromCollection = col.findItem(item, (a, b) => this.isEqual(a, b));
      if (fromCollection !== undefined) {
        return col.itemLabel(fromCollection);
      }
      const fromWindow = this.#findInExternalWindow(item);
      if (fromWindow !== undefined) {
        return col.itemLabel(fromWindow);
      }
      return stringifyAsLabel(item, this.#options.itemToStringLabel());
    }
    if (item === null || item === undefined) {
      return '';
    }
    const toLabel = this.#options.itemToStringLabel();
    if (
      !toLabel &&
      typeof item === 'object' &&
      'label' in item &&
      typeof (item as any).label === 'function'
    ) {
      return (item as any).value != null ? String((item as any).value) : '';
    }
    return stringifyAsLabel(item, toLabel);
  }

  /**
   * Resolves a display label for `<Combobox.Value />` when `value` is null/undefined and `items`
   * contains a plain `{ value: null, label }` entry (never for `createItems` collections).
   */
  getNullItemLabel(): any {
    if (this.itemCollection) {
      return undefined;
    }
    const raw = this.rawItems;
    if (!raw) return undefined;
    const flat = flattenLeafItems(raw);
    for (const item of flat) {
      if (
        item != null &&
        typeof item === 'object' &&
        'value' in item &&
        item.value === null &&
        'label' in item &&
        item.label != null
      ) {
        return item.label;
      }
    }
    return undefined;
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

  get hasSelectedValue(): boolean {
    if (this.freeSolo) {
      return this.inputValue.length > 0;
    }
    const val = this.value;
    if (this.multiple) {
      return Array.isArray(val) && val.length > 0;
    }
    return val !== null && val !== undefined;
  }

  isSelected(itemValue: any): boolean {
    if (this.freeSolo) {
      return false;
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
    return (this.value !== null && this.value !== undefined) || this.inputValue.length > 0;
  }

  /**
   * Resolves a browser-autofilled string from the hidden `<input>` to a matching item value.
   * Priority: serialized value match before rendered label match (case-insensitive fallback).
   */
  findAutofillMatch(rawText: string): { found: boolean; value: any } {
    const col = this.itemCollection;
    const raw = this.rawItems;
    const lower = rawText.toLowerCase();

    // Pass 1: serialized value match across rawItems and mounted items
    if (raw) {
      const flat = flattenLeafItems(raw);
      for (const item of flat) {
        if (item == null) continue;
        const candidateValue = col ? col.value(item) : item;
        const serialized = this.getSerializedValue(candidateValue);
        if (serialized === rawText || (serialized !== '' && serialized.toLowerCase() === lower)) {
          return { found: true, value: candidateValue };
        }
      }
    }
    this.#ensureSorted();
    for (const entry of this.#items) {
      const candidateValue = entry.getValue();
      const serialized = this.getSerializedValue(candidateValue);
      if (serialized === rawText || (serialized !== '' && serialized.toLowerCase() === lower)) {
        return { found: true, value: candidateValue };
      }
    }

    // Pass 2: label match across rawItems and mounted item textContent
    if (raw) {
      const flat = flattenLeafItems(raw);
      for (const item of flat) {
        if (item == null) continue;
        const candidateValue = col ? col.value(item) : item;
        const candidateLabel = col ? col.itemLabel(item) : this.getItemLabel(item);
        if (
          candidateLabel !== '' &&
          (candidateLabel === rawText || candidateLabel.toLowerCase() === lower)
        ) {
          return { found: true, value: candidateValue };
        }
      }
    }
    for (const entry of this.#items) {
      const textLabel = entry.element.textContent?.trim() ?? '';
      const entryLabel = entry.getLabel();
      if (
        (textLabel !== '' && (textLabel === rawText || textLabel.toLowerCase() === lower)) ||
        (entryLabel !== '' && (entryLabel === rawText || entryLabel.toLowerCase() === lower))
      ) {
        return { found: true, value: entry.getValue() };
      }
    }

    return { found: false, value: undefined };
  }

  #commitAutofillMatch(matchedValue: any, event?: Event): void {
    const details = createChangeEventDetails<ComboboxRootChangeEventReason>(
      REASONS.none,
      event as MouseEvent | PointerEvent | KeyboardEvent | undefined,
    );
    this.#options.onValueChange(matchedValue, details);
    if (!details.isCanceled) {
      const accepted = this.#options.commitValue(matchedValue);
      if (accepted) {
        untrack(() => {
          this.#hasEditedInput = false;
        });
        if (!this.#inputInsidePopup) {
          this.setInputValue(this.getItemLabel(matchedValue), REASONS.none, event);
        }
      }
    }
  }

  applyAutofill(rawText: string, event?: Event): boolean {
    if (this.disabled || this.readOnly || this.multiple) return false;
    if (rawText === '') return false;
    const match = this.findAutofillMatch(rawText);
    if (match.found) {
      this.#commitAutofillMatch(match.value, event);
      return true;
    }
    if (!this.mounted && !this.#forceMounted) {
      this.forceMount(true);
      queueMicrotask(() => {
        if (this.disabled || this.readOnly || this.multiple) return;
        const retry = this.findAutofillMatch(rawText);
        if (retry.found) {
          this.#commitAutofillMatch(retry.value, event);
        }
      });
    }
    return false;
  }

  #resetListScrollTop(): void {
    const list = this.#listElement;
    if (this.virtualized || !list) return;
    const popup = this.#popupElement;
    for (const ancestor of getOverflowAncestors(list.firstElementChild ?? list)) {
      if (
        !isHTMLElement(ancestor) ||
        (popup ? !contains(popup, ancestor) : ancestor.getAttribute('role') === 'dialog')
      ) {
        break;
      }
      const overflowY = ancestor.ownerDocument.defaultView?.getComputedStyle(ancestor).overflowY;
      if (
        (overflowY === 'auto' || overflowY === 'scroll') &&
        ancestor.scrollHeight > ancestor.clientHeight
      ) {
        ancestor.scrollTop = 0;
        break;
      }
    }
  }

  setInputValue(
    next: string,
    reason: ComboboxRootChangeEventReason = REASONS.inputChange,
    event?: Event,
    options?: { isTypedInput?: boolean; isItemPress?: boolean },
  ): boolean {
    this.clearInlineInputValue();
    const details = createChangeEventDetails<ComboboxRootChangeEventReason>(
      reason,
      event as MouseEvent | PointerEvent | KeyboardEvent | undefined,
      undefined,
      options?.isItemPress !== undefined ? { isItemPress: options.isItemPress } : undefined,
    );
    this.#options.onInputValueChange(next, details);
    if (details.isCanceled) {
      return false;
    }

    const isTypedInput = options?.isTypedInput ?? true;
    this.#hadInputClear = reason === REASONS.inputClear;

    if (reason === REASONS.inputChange) {
      if (this.open && this.#closeQuery !== null) {
        untrack(() => {
          this.#closeQuery = null;
        });
      }
      if (isTypedInput) {
        this.pendingQueryHighlight = { hasQuery: next.trim() !== '' };
        this.#resetListScrollTop();
        if (!this.autoHighlight && this.#highlight.current) {
          this.setHighlightedEntry(null, 'none', event);
        }
      }
    } else if (reason === REASONS.inputClear && next === '' && this.#inputInsidePopup) {
      this.pendingQueryHighlight = { hasQuery: false, selection: true };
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
      if (reason === REASONS.inputChange && isTypedInput) {
        untrack(() => {
          this.#hasEditedInput = next.trim() !== '';
        });
      }
      const valueAccepted = this.#options.commitValue(next);
      if (!valueAccepted) {
        return false;
      }
      this.#options.commitInputValue(next);
      return true;
    }

    if (reason === REASONS.inputChange && isTypedInput) {
      untrack(() => {
        this.#hasEditedInput = next.trim() !== '';
      });
    }
    const inputAccepted = this.#options.commitInputValue(next);
    if (!inputAccepted) {
      return false;
    }
    if (
      !this.multiple &&
      !this.#inputInsidePopup &&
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
    if (this.#inputInsidePopup) {
      untrack(() => {
        this.#hasEditedInput = false;
      });
      if (this.inputValue !== '') {
        this.setInputValue('', REASONS.inputClear, event);
      }
      return;
    }
    const targetText = this.multiple ? '' : this.value != null ? this.getItemLabel(this.value) : '';
    untrack(() => {
      this.#hasEditedInput = false;
    });
    if (this.inputValue !== targetText) {
      this.setInputValue(
        targetText,
        targetText === '' && !this.multiple ? REASONS.inputClear : reason,
        event,
      );
    }
  }

  selectItem(itemValue: any, event?: Event): void {
    if (this.disabled || this.readOnly) return;
    const originatingEvent = this.selectionEvent ?? event;
    this.clearInlineInputValue();

    if (this.freeSolo) {
      const label = this.getItemLabel(itemValue);
      if (this.fillInputOnItemPress) {
        this.setInputValue(label, REASONS.itemPress, originatingEvent);
      }
      this.setOpen(
        false,
        createChangeEventDetails(
          REASONS.itemPress,
          originatingEvent as MouseEvent | PointerEvent | KeyboardEvent | undefined,
        ),
      );
      return;
    }

    let nextValue: any;
    let wasSelected = false;
    if (this.multiple) {
      const current = Array.isArray(this.value) ? this.value : [];
      wasSelected = current.some((v) => this.isEqual(itemValue, v));
      nextValue = wasSelected
        ? current.filter((v) => !this.isEqual(itemValue, v))
        : [...current, itemValue];
    } else {
      nextValue = itemValue;
    }

    const details = createChangeEventDetails<ComboboxRootChangeEventReason>(
      REASONS.itemPress,
      originatingEvent as MouseEvent | PointerEvent | KeyboardEvent | undefined,
    );
    this.#options.onValueChange(nextValue, details);
    if (details.isCanceled) {
      return;
    }

    const accepted = this.#options.commitValue(nextValue);
    if (this.multiple) {
      const wasFiltering = this.inputValue.trim() !== '';
      if (wasFiltering) {
        if (this.#inputInsidePopup) {
          untrack(() => {
            this.#hasEditedInput = false;
          });
          this.setInputValue('', REASONS.inputClear, originatingEvent, { isItemPress: true });
          if (this.pendingQueryHighlight && !wasSelected) {
            this.pendingQueryHighlight.toggledValue = itemValue;
          }
        } else {
          this.setOpen(
            false,
            createChangeEventDetails(
              REASONS.itemPress,
              originatingEvent as MouseEvent | PointerEvent | KeyboardEvent | undefined,
            ),
          );
        }
      } else {
        untrack(() => {
          this.#hasEditedInput = false;
        });
        const entry = this.getConnectedItems().find((e) => this.isEqual(e.getValue(), itemValue));
        if (entry) {
          this.setHighlightedEntry(entry, 'pointer', originatingEvent);
        }
      }
    } else {
      const hadEdited = this.#hasEditedInput;
      const prevQuery = this.inputValue.trim();
      if (!this.#inputInsidePopup && this.fillInputOnItemPress) {
        this.setInputValue(this.getItemLabel(itemValue), REASONS.itemPress, originatingEvent);
        if (!accepted) {
          this.syncInputToSelectedValue(REASONS.none, originatingEvent);
        }
      }
      this.setOpen(
        false,
        createChangeEventDetails(
          REASONS.itemPress,
          originatingEvent as MouseEvent | PointerEvent | KeyboardEvent | undefined,
        ),
        hadEdited ? prevQuery : undefined,
      );
      untrack(() => {
        this.#hasEditedInput = false;
      });
      return;
    }
  }

  selectByTypeahead(itemValue: any, event?: Event): void {
    if (this.disabled || this.readOnly || this.multiple) return;
    const details = createChangeEventDetails<ComboboxRootChangeEventReason>(
      REASONS.none,
      event as KeyboardEvent | undefined,
    );
    this.#options.onValueChange(itemValue, details);
    if (!details.isCanceled) {
      const accepted = this.#options.commitValue(itemValue);
      if (accepted) {
        untrack(() => {
          this.#hasEditedInput = false;
        });
        this.setInputValue(this.getItemLabel(itemValue), REASONS.none, event);
      }
    }
  }

  removeChipValue(
    chipValue: any,
    event?: Event,
    reason: ComboboxRootChangeEventReason = REASONS.chipRemovePress,
  ): ReturnType<typeof createChangeEventDetails<ComboboxRootChangeEventReason>> | null {
    if (this.disabled || this.readOnly || !this.multiple) return null;
    const current = Array.isArray(this.value) ? this.value : [];
    const nextValue = current.filter((v) => !this.isEqual(chipValue, v));
    const details = createChangeEventDetails<ComboboxRootChangeEventReason>(
      reason,
      event as MouseEvent | PointerEvent | KeyboardEvent | undefined,
    );
    this.#options.onValueChange(nextValue, details);
    if (!details.isCanceled) {
      this.#options.commitValue(nextValue);
      this.#clearHighlightIfMatchesValue(chipValue, event);
    }
    return details;
  }

  removeChipAtIndex(
    index: number,
    event?: Event,
    reason: ComboboxRootChangeEventReason = REASONS.chipRemovePress,
  ): ReturnType<typeof createChangeEventDetails<ComboboxRootChangeEventReason>> | null {
    if (this.disabled || this.readOnly || !this.multiple) return null;
    const current = Array.isArray(this.value) ? this.value : [];
    const inRange = index >= 0 && index < current.length;
    const removedVal = inRange ? current[index] : undefined;
    const nextValue = inRange ? current.filter((_, i) => i !== index) : [...current];
    const details = createChangeEventDetails<ComboboxRootChangeEventReason>(
      reason,
      event as MouseEvent | PointerEvent | KeyboardEvent | undefined,
    );
    this.#options.onValueChange(nextValue, details);
    if (!details.isCanceled && inRange) {
      this.#options.commitValue(nextValue);
      this.#clearHighlightIfMatchesValue(removedVal, event);
    }
    return details;
  }

  #clearHighlightIfMatchesValue(removedVal: any, event?: Event): void {
    const currentEl = this.#highlight.current;
    if (!currentEl) return;
    const entry = this.#items.find((i) => i.element === currentEl);
    if (entry && this.isEqual(entry.getValue(), removedVal)) {
      const origin = this.#hasHighlightFromPointer ? 'pointer' : 'none';
      this.setHighlightedEntry(null, origin, event);
    }
  }

  clear(event?: Event): void {
    if (this.disabled || this.readOnly) return;
    this.setHighlightedEntry(null, 'none', event);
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

  markItemsDirty(): void {
    this.#itemsDirty = true;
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
    this.#rebuildListElements();
  }

  #rebuildListElements(): void {
    if (this.virtualized) {
      const next: Array<HTMLElement | null> = [];
      for (const entry of this.#items) {
        const idx = entry.getIndex?.();
        if (idx !== undefined && idx >= 0) {
          next[idx] = entry.element;
        }
      }
      this.#listElements = next;
    } else {
      this.#listElements = this.#items.map((e) => e.element);
    }
  }

  getListElements(): Array<HTMLElement | null> {
    this.#ensureSorted();
    return this.#listElements;
  }

  getListElementAt(index: number): HTMLElement | null | undefined {
    this.#ensureSorted();
    return this.#listElements[index];
  }

  resolveVirtualizedIndex(itemValue: any): number {
    if (itemValue === undefined) return -1;
    const vals = this.flatFilteredValues;
    for (let i = 0; i < vals.length; i += 1) {
      if (this.isEqual(vals[i], itemValue)) {
        return i;
      }
    }
    return -1;
  }

  snapshotTypeaheadItems(): void {
    if (this.rawItems !== undefined) return;
    this.#ensureSorted();
    if (this.#items.length > 0) {
      this.#lastKnownItems = this.#items
        .filter((e) => !e.isDisabled())
        .map((e) => ({
          value: e.getValue(),
          label: e.getLabel(),
          index: e.getIndex?.(),
        }));
    }
  }

  getTypeaheadEntries(): Array<{ value: any; label: string }> {
    const col = this.itemCollection;
    const raw = this.rawItems;
    if (raw !== undefined) {
      const flat = flattenLeafItems(raw);
      return flat
        .filter((item) => item != null)
        .map((item) => ({
          value: col ? col.value(item) : item,
          label: col ? col.itemLabel(item) : this.getItemLabel(item),
        }));
    }
    this.#ensureSorted();
    if (this.#items.length > 0) {
      return this.#items
        .filter((e) => !e.isDisabled())
        .map((e) => ({ value: e.getValue(), label: e.getLabel() }));
    }
    return this.#lastKnownItems;
  }

  registerItem(entry: ComboboxOptionEntry): () => void {
    this.#items.push(entry);
    this.#itemsDirty = true;
    untrack(() => {
      this.#mountedItemCount = this.#items.length;
      this.#itemsVersion += 1;
      this.syncSelectedIndex(false);
      if (
        this.virtualized &&
        this.#pendingVirtualizedIndex !== null &&
        entry.getIndex?.() === this.#pendingVirtualizedIndex
      ) {
        this.#pendingVirtualizedIndex = null;
        this.setHighlightedEntry(entry, 'none');
      }
    });

    return () => {
      const idx = this.#items.indexOf(entry);
      if (idx !== -1) this.#items.splice(idx, 1);
      this.#itemsDirty = true;
      untrack(() => {
        this.#mountedItemCount = this.#items.length;
        this.#itemsVersion += 1;
        if (this.#highlight.current === entry.element) {
          this.#highlight.set(null);
          this.#lastEmittedIndex = -1;
          this.#highlightedId = undefined;
          this.#activeIndex = null;
        }
        this.syncSelectedIndex(false);
      });
    };
  }

  getConnectedItems(): ComboboxOptionEntry[] {
    this.#ensureSorted();
    return this.#items.filter((i) => i.element.isConnected);
  }

  getEnabledItems(): ComboboxOptionEntry[] {
    this.#ensureSorted();
    return this.#items.filter((i) => !i.isDisabled() && i.element.isConnected);
  }

  setVirtualizedActiveIndex(
    index: number,
    itemValue: any,
    reason: 'keyboard' | 'pointer' | 'none' = 'none',
    event?: Event,
  ): void {
    this.#pendingVirtualizedIndex = index;
    untrack(() => {
      this.#activeIndex = index;
    });
    if (this.#lastEmittedIndex !== index) {
      this.#lastEmittedIndex = index;
      this.#options.onItemHighlighted?.(itemValue, {
        reason,
        event: event ?? new Event('base-ui'),
        index,
      } as ComboboxHighlightEventDetails);
    }
  }

  get listQuery(): string | null {
    const hasItemData = this.rawItems !== undefined || this.rawFilteredItems !== undefined;
    if (!hasItemData || (!this.open && !this.inline)) {
      return null;
    }
    const single = !this.freeSolo && !this.multiple;
    const inputTracksSelection = single && !this.hasInputValue && !this.#inputInsidePopup;
    const syncLabelOnItemsChange = inputTracksSelection && !this.#hasEditedInput;
    if (syncLabelOnItemsChange) {
      return this.value != null ? this.getItemLabel(this.value) : '';
    }
    return this.inputValue.trim();
  }

  get hasPreservedHighlightChoice(): boolean {
    return this.#lastHighlight.query !== null && this.#lastHighlight.value !== undefined;
  }

  setHighlightedEntry(
    entry: ComboboxOptionEntry | null,
    reason: 'keyboard' | 'pointer' | 'none' = 'keyboard',
    event?: Event,
    options?: { preserveChoice?: boolean },
  ): void {
    this.#pendingVirtualizedIndex = null;
    const prevElement = this.#highlight.current;
    const nextElement = entry?.element ?? null;
    this.#highlight.set(nextElement);
    if (!options?.preserveChoice) {
      this.#hasHighlightFromPointer = nextElement !== null && reason === 'pointer';
    }
    if (reason === 'pointer') {
      this.pointerModality = true;
    } else if (reason === 'keyboard' || reason === 'none') {
      if (!options?.preserveChoice) {
        this.pointerModality = false;
      }
    }

    let nextIndex = -1;
    if (entry) {
      this.#ensureSorted();
      const explicitIdx = entry.getIndex?.();
      nextIndex =
        explicitIdx !== undefined && explicitIdx >= 0
          ? explicitIdx
          : this.#items.findIndex((i) => i.element === entry.element);
    }

    const nextValue = entry ? entry.getValue() : undefined;
    this.#lastHighlight.value = nextValue;
    this.#lastHighlight.index = entry ? nextIndex : -1;
    if (!options?.preserveChoice) {
      this.#lastHighlight.pointer = nextElement !== null && reason === 'pointer';
      this.#lastHighlight.query = entry === null || reason === 'none' ? null : this.listQuery;
    }

    untrack(() => {
      this.#highlightedId = entry?.id;
      this.#activeIndex = entry ? nextIndex : null;
      if (this.enableInlineCompletion && !this.#lastHighlight.pointer) {
        this.#inlineInputValue = entry ? entry.getLabel() : '';
      }
    });

    const prevIndex = this.#lastEmittedIndex;
    const prevValue = this.#lastEmittedValue;
    const isSameEmitted =
      prevIndex === nextIndex &&
      prevElement === nextElement &&
      (nextIndex === -1 || this.isEqual(prevValue, nextValue));
    if (!isSameEmitted && !(nextIndex === -1 && prevIndex === -1)) {
      this.#lastEmittedIndex = nextIndex;
      this.#lastEmittedValue = nextValue;
      this.#options.onItemHighlighted?.(nextValue, {
        reason,
        event: event ?? new Event('base-ui'),
        index: nextIndex,
      } as ComboboxHighlightEventDetails);
    }

    if (entry?.element && reason !== 'pointer' && !this.#lastHighlight.pointer) {
      entry.element.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    }
  }

  syncHighlightOnRefresh(isListActive: boolean): void {
    const currentListQuery = this.listQuery;
    if (!isListActive) {
      this.#lastHighlight.query = null;
      return;
    }
    if (this.#lastHighlight.query !== currentListQuery || this.pendingQueryHighlight) {
      this.#lastHighlight.query = null;
    }
    if (this.pendingQueryHighlight) {
      return;
    }

    // Re-sort in case keyed items reordered in the DOM without remounting.
    this.#itemsDirty = true;
    const connected = this.getConnectedItems();

    // Preserve a keyboard or pointer navigation choice across results refresh for the same query.
    if (this.#lastHighlight.query !== null && this.#lastHighlight.value !== undefined) {
      const targetEntry = connected.find((e) =>
        this.isEqual(e.getValue(), this.#lastHighlight.value),
      );
      if (targetEntry) {
        const newIdx = connected.indexOf(targetEntry);
        const targetVal = targetEntry.getValue();
        const needsReemit =
          this.#highlight.current !== targetEntry.element ||
          this.#activeIndex !== newIdx ||
          this.#lastEmittedIndex !== newIdx ||
          !Object.is(this.#lastHighlight.value, targetVal);
        if (needsReemit) {
          this.setHighlightedEntry(targetEntry, 'none', undefined, { preserveChoice: true });
        } else if (this.enableInlineCompletion && !this.#lastHighlight.pointer) {
          const nextLabel = targetEntry.getLabel();
          if (this.#inlineInputValue !== nextLabel) {
            untrack(() => {
              this.#inlineInputValue = nextLabel;
            });
          }
        }
        return;
      }

      // Previously chosen item disappeared from the refreshed list.
      this.#lastHighlight.query = null;
      if (
        this.autoHighlightMode === 'always' ||
        (this.autoHighlightMode === true && this.inputValue.trim() !== '')
      ) {
        this.setHighlightedEntry(connected[0] ?? null, 'none');
      } else {
        this.setHighlightedEntry(null, 'none');
      }
      return;
    }

    // No explicit navigation choice: update autoHighlight to the first refreshed result when active.
    // For `autoHighlight={true}` (input-change mode), only refresh an existing highlight — never
    // spontaneously create one from `null` outside `pendingQueryHighlight`.
    const shouldRefreshAutoHighlight =
      this.autoHighlightMode === 'always' ||
      (this.autoHighlightMode === true &&
        this.inputValue.trim() !== '' &&
        (this.#highlight.current !== null || this.#lastEmittedIndex !== -1));

    if (shouldRefreshAutoHighlight) {
      const first = connected[0] ?? null;
      if (first) {
        if (this.#highlight.current !== first.element || this.#activeIndex !== 0) {
          this.setHighlightedEntry(first, 'none');
        }
      } else if (this.#highlight.current !== null || this.#lastEmittedIndex !== -1) {
        this.setHighlightedEntry(null, 'none');
      }
      return;
    }

    // Without autoHighlight or preserved choice, if the highlighted element is still connected
    // keep its activeIndex in sync; if it disconnected, clear the highlight.
    const currentEl = this.#highlight.current;
    if (currentEl) {
      const currentEntry = connected.find((e) => e.element === currentEl);
      if (!currentEntry) {
        this.setHighlightedEntry(null, 'none');
      } else {
        const nextIdx = connected.indexOf(currentEntry);
        if (this.#activeIndex !== nextIdx) {
          this.setHighlightedEntry(currentEntry, 'none');
        }
      }
    }
  }

  highlightSelectedOr(fallback: 'first' | 'last', event?: Event): void {
    const enabled = this.getEnabledItems();
    if (enabled.length === 0) {
      this.setHighlightedEntry(null, 'keyboard', event);
      return;
    }
    const selected = enabled.find((e) => this.isSelected(e.getValue()));
    if (selected) {
      this.setHighlightedEntry(selected, 'keyboard', event);
      return;
    }
    this.setHighlightedEntry(
      fallback === 'first' ? enabled[0]! : enabled[enabled.length - 1]!,
      'keyboard',
      event,
    );
  }

  moveGridHighlight(dir: 'up' | 'down' | 'left' | 'right', isRtl: boolean, event?: Event): boolean {
    const items = this.getConnectedItems();
    if (items.length === 0) return false;

    const current = this.#highlight.current;
    if (!current) {
      if (dir === 'down') {
        this.setHighlightedEntry(items[0]!, 'keyboard', event);
        return true;
      }
      if (dir === 'up') {
        this.setHighlightedEntry(items[items.length - 1]!, 'keyboard', event);
        return true;
      }
      // When nothing is highlighted in grid mode, ArrowLeft/ArrowRight move the input caret instead.
      return false;
    }

    // Group connected items by their enclosing `[role="row"]` element in DOM order
    const rowMap = new Map<Element | null, ComboboxOptionEntry[]>();
    const rows: ComboboxOptionEntry[][] = [];
    for (const entry of items) {
      const rowEl = entry.element.closest('[role="row"]');
      let row = rowMap.get(rowEl);
      if (!row) {
        row = [];
        rowMap.set(rowEl, row);
        rows.push(row);
      }
      row.push(entry);
    }

    let rIdx = -1;
    let cIdx = -1;
    for (let r = 0; r < rows.length; r += 1) {
      const c = rows[r]!.findIndex((e) => e.element === current);
      if (c !== -1) {
        rIdx = r;
        cIdx = c;
        break;
      }
    }
    if (rIdx === -1) return false;

    if (dir === 'left' || dir === 'right') {
      const step = (dir === 'right' ? 1 : -1) * (isRtl ? -1 : 1);
      const row = rows[rIdx]!;
      const nextCol = cIdx + step;
      if (nextCol >= 0 && nextCol < row.length) {
        this.setHighlightedEntry(row[nextCol]!, 'keyboard', event);
      } else if (this.loopFocus) {
        const nextRowIdx = (rIdx + (step > 0 ? 1 : -1) + rows.length) % rows.length;
        const nextRow = rows[nextRowIdx]!;
        this.setHighlightedEntry(
          step > 0 ? nextRow[0]! : nextRow[nextRow.length - 1]!,
          'keyboard',
          event,
        );
      }
      return true;
    }

    const rowStep = dir === 'down' ? 1 : -1;
    const rawNextRow = rIdx + rowStep;
    let targetRowIdx: number;
    if (rawNextRow < 0 || rawNextRow >= rows.length) {
      if (!this.loopFocus) return true;
      if (!this.autoHighlight) {
        this.setHighlightedEntry(null, 'keyboard', event);
        return true;
      }
      targetRowIdx = (rawNextRow + rows.length) % rows.length;
    } else {
      targetRowIdx = rawNextRow;
    }
    const targetRow = rows[targetRowIdx]!;
    const targetCol = Math.min(cIdx, targetRow.length - 1);
    this.setHighlightedEntry(targetRow[targetCol]!, 'keyboard', event);
    return true;
  }

  moveHighlight(delta: 1 | -1 | 'first' | 'last', event?: Event): void {
    const list = this.getConnectedItems();
    if (list.length === 0) {
      this.setHighlightedEntry(null, 'keyboard', event);
      return;
    }
    if (delta === 'first') {
      this.setHighlightedEntry(list[0]!, 'keyboard', event);
      return;
    }
    if (delta === 'last') {
      this.setHighlightedEntry(list[list.length - 1]!, 'keyboard', event);
      return;
    }
    const current = this.#highlight.current;
    const currentIdx = current ? list.findIndex((i) => i.element === current) : -1;
    let nextIdx: number;
    if (currentIdx === -1) {
      nextIdx = delta > 0 ? 0 : list.length - 1;
    } else {
      const rawNext = currentIdx + delta;
      if (rawNext < 0 || rawNext >= list.length) {
        if (!this.loopFocus) {
          return;
        }
        // Match upstream AriaCombobox `allowEscape: loopFocus && !autoHighlight`:
        // moving past first/last item clears highlight back to the input before wrapping on next press.
        if (!this.autoHighlight) {
          this.setHighlightedEntry(null, 'keyboard', event);
          return;
        }
        nextIdx = (rawNext + list.length) % list.length;
      } else {
        nextIdx = rawNext;
      }
    }
    this.setHighlightedEntry(list[nextIdx]!, 'keyboard', event);
  }

  selectHighlighted(event?: Event): boolean {
    if (this.disabled || this.readOnly) return false;
    const current = this.#highlight.current;
    if (!current) return false;
    const entry = this.#items.find((i) => i.element === current);
    if (!entry || entry.isDisabled()) return false;
    this.selectionEvent = event ?? null;
    try {
      entry.element.click();
    } finally {
      this.selectionEvent = null;
    }
    return true;
  }

  handleInterruptedReopen(isInputChange: boolean): void {
    const selectedLabel =
      !this.freeSolo && !this.multiple && this.value != null ? this.getItemLabel(this.value) : '';
    const clearsPendingInput =
      !isInputChange &&
      this.#inputInsidePopup &&
      !this.inline &&
      this.inputValue !== '' &&
      (this.inputValue.trim() === this.#closeQuery || this.inputValue === selectedLabel);

    if (
      !isInputChange &&
      (clearsPendingInput || this.inputValue === '' || this.inputValue === selectedLabel)
    ) {
      untrack(() => {
        this.#hasEditedInput = false;
      });
    }

    untrack(() => {
      this.#closeQuery = null;
    });

    if (clearsPendingInput) {
      this.setInputValue('', REASONS.inputClear);
    }
  }

  clearAfterUnmount(): void {
    this.#pendingVirtualizedIndex = null;
    this.#lastHighlight = { value: undefined, index: -1, query: null, pointer: false };
    this.setHighlightedEntry(null, 'none');
    this.#lastEmittedIndex = -1;
    this.#lastEmittedValue = undefined;
    this.pointerModality = false;
    this.pointerDownItemElement = null;
    this.dragSelectFromTrigger = false;
    untrack(() => {
      this.#highlightedId = undefined;
      this.#activeIndex = null;
      this.#inlineInputValue = '';
      this.#preventUnmountingOnClose = false;
      this.#hasEditedInput = false;
      this.#closeQuery = null;
    });

    if (this.multiple && this.inputValue !== '' && !this.#hadInputClear) {
      this.setInputValue('', REASONS.inputClear);
    } else if (!this.freeSolo && !this.multiple) {
      if (this.#inputInsidePopup) {
        if (this.inputValue !== '') {
          this.setInputValue('', REASONS.inputClear);
        }
      } else {
        const expected = this.value != null ? this.getItemLabel(this.value) : '';
        if (this.inputValue !== expected) {
          this.setInputValue(expected, expected === '' ? REASONS.inputClear : REASONS.none);
        }
      }
    }
  }

  setOpen = (
    nextOpen: boolean,
    eventDetails: Omit<ComboboxRootChangeEventDetails, 'preventUnmountOnClose'> & {
      preventUnmountOnClose?: () => void;
    },
    closeQueryOverride?: string,
  ): void => {
    if (this.open === nextOpen) {
      return;
    }
    if (nextOpen && this.disabled) {
      return;
    }

    if (
      eventDetails.reason === REASONS.escapeKey &&
      this.rawItems !== undefined &&
      this.flatFilteredValues.length === 0 &&
      !this.#emptyPresent
    ) {
      eventDetails.allowPropagation();
    }

    const shouldPreventUnmount = attachPreventUnmountOnClose(eventDetails);
    const details = eventDetails as ComboboxRootChangeEventDetails;

    this.#options.onOpenChange(nextOpen, details);

    if (
      this.pendingQueryHighlight?.hasQuery &&
      (details.reason === REASONS.inputChange) === details.isCanceled
    ) {
      this.pendingQueryHighlight = null;
    }

    if (details.isCanceled) {
      return;
    }

    if (nextOpen && this.#closeQuery !== null) {
      this.handleInterruptedReopen(details.reason === REASONS.inputChange);
    }

    if (!nextOpen) {
      this.#lastHighlight.query = null;
      this.syncSelectedIndex(false);
      this.snapshotTypeaheadItems();
      this.pointerDownItemElement = null;
      this.dragSelectFromTrigger = false;
      if (this.#hasEditedInput || closeQueryOverride !== undefined) {
        const currentQuery = closeQueryOverride ?? this.inputValue.trim();
        if (!this.inline) {
          untrack(() => {
            this.#closeQuery = currentQuery;
          });
        }
        if (!this.freeSolo && !this.multiple && currentQuery === '') {
          untrack(() => {
            this.#hasEditedInput = false;
          });
        } else if (this.multiple && (!this.#inputInsidePopup || this.inline)) {
          this.setInputValue('', REASONS.inputClear, details.event, {
            isItemPress: details.reason === REASONS.itemPress,
          });
        }
      }
    }

    const nextInstantType = getPressPopupInstantType(nextOpen, details.reason, details.event);
    untrack(() => {
      this.#instantType = nextInstantType;
    });

    this.floatingRootContext.dispatchOpenChange(nextOpen, details);

    if (nextOpen) {
      this.#preventUnmountingOnClose = false;
    } else {
      this.clearInlineInputValue();
      if (shouldPreventUnmount()) {
        this.#preventUnmountingOnClose = true;
      }
    }

    this.#options.commitOpen(nextOpen);
  };

  forceUnmount(): void {
    if (this.open) return;
    this.#options.onForceUnmount();
  }
}
