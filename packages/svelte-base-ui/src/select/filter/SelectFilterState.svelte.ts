import { getContext, setContext, untrack } from 'svelte';
import { SvelteMap } from 'svelte/reactivity';
import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
import { createControllableState } from '../../internals/createControllableState.svelte.js';
import { getFilter } from '../../internals/filter.js';
import { findItemIndex } from '../../internals/itemEquality.js';
import { REASONS } from '../../internals/reasons.js';
import { Timeout } from '../../utils/timeout.svelte.js';
import type { SelectStore } from '../store/SelectStore.svelte.js';
import type {
  SelectFilterProviderChangeEventDetails,
  SelectFilterProviderOptions,
} from '../types.js';

const SELECT_FILTER_PROVIDER_KEY = Symbol('BaseUISelectFilterProviderContext');
const SELECT_FILTER_RUNTIME_KEY = Symbol('BaseUISelectFilterRuntimeContext');
const SELECT_FILTER_GROUP_KEY = Symbol('BaseUISelectFilterGroupContext');

export interface SelectFilterProviderContextValue {
  readonly value: string | undefined;
  readonly defaultValue: string;
  readonly onValueChange: SelectFilterProviderOptions['onValueChange'];
  readonly filter: SelectFilterProviderOptions['filter'];
  readonly autoHighlight: boolean | 'always';
  readonly locale: Intl.LocalesArgument | undefined;
  writeValue(next: string): void;
}

export function setSelectFilterProviderContext(
  value: SelectFilterProviderContextValue | null,
): void {
  setContext(SELECT_FILTER_PROVIDER_KEY, value);
}

export function useSelectFilterProviderContext(): SelectFilterProviderContextValue | null {
  return (
    getContext<SelectFilterProviderContextValue | null | undefined>(SELECT_FILTER_PROVIDER_KEY) ??
    null
  );
}

export interface SelectFilterItemRegistration {
  getText: () => string | undefined;
}

export interface SelectFilterGroupContextValue {
  registerItem(id: symbol, retained: boolean): () => void;
}

export function setSelectFilterGroupContext(value: SelectFilterGroupContextValue | null): void {
  setContext(SELECT_FILTER_GROUP_KEY, value);
}

export function useSelectFilterGroupContext(): SelectFilterGroupContextValue | null {
  return (
    getContext<SelectFilterGroupContextValue | null | undefined>(SELECT_FILTER_GROUP_KEY) ?? null
  );
}

export class SelectFilterRuntime {
  readonly store: SelectStore;
  readonly parent: SelectFilterRuntime | null;
  readonly provider: SelectFilterProviderContextValue;
  readonly defaultListId: string;

  private readonly valueState: ReturnType<typeof createControllableState<string>>;
  private readonly registeredItems = new SvelteMap<symbol, SelectFilterItemRegistration>();
  private readonly elementToFilterId = new WeakMap<HTMLElement, symbol>();
  private readonly keyboardResetTimeout = Timeout.create();
  private registryVersion = $state(0);
  private lastFilterQuery: string | null = null;
  private previousOpen: boolean;
  private pendingReset = false;
  private pendingAutoHighlight = false;
  private previousItems: HTMLElement[] | null = null;
  private toggledItem: { value: unknown } | null = null;
  private toggledSeq = $state(0);

  /** Whether the trigger was last pressed by a screen reader (`isVirtualPointerEvent`). */
  virtualPress = false;
  /** The `<Select.Input>` element holding real focus while open. */
  focusOwner = $state.raw<HTMLElement | null>(null);
  closeQuery = $state<string | null>(null);
  queryChanged = $state(false);
  renderedListId = $state<string | undefined>(undefined);
  inputFocusVisible = $state(false);
  keyboardModality = $state(false);
  visibleItemIds = $state.raw<ReadonlySet<symbol> | null>(null);
  registeredItemCount = $state(0);

  constructor(
    store: SelectStore,
    provider: SelectFilterProviderContextValue,
    parent: SelectFilterRuntime | null,
    defaultListId: string,
  ) {
    this.store = store;
    this.provider = provider;
    this.parent = parent;
    this.defaultListId = defaultListId;
    this.previousOpen = store.open;

    this.valueState = createControllableState<string>({
      prop: () => this.provider.value,
      onPropWrite: (next) => {
        this.provider.writeValue(next);
      },
      defaultValue: () => this.provider.defaultValue,
      name: 'SelectFilterProvider',
      state: 'value',
    });

    // Register multiple-select toggle hook: clears non-whitespace query and remembers toggled item
    store.onItemToggle = (itemValue, eventDetails) => {
      if (this.valueState.current.trim() === '') {
        return;
      }
      this.toggledItem = { value: itemValue };
      const clearDetails = createChangeEventDetails(
        REASONS.inputClear,
        eventDetails.event,
        undefined,
        { isItemPress: true },
      ) as SelectFilterProviderChangeEventDetails;
      this.setValue('', clearDetails);
      if (clearDetails.isCanceled) {
        this.toggledItem = null;
      } else {
        untrack(() => {
          this.toggledSeq += 1;
        });
      }
    };

    // Sync inputFocusVisible and keyboardModality when keyboardOpen changes, and reset
    // keyboardModality + queryChanged on every open transition (#6401).
    let prevKeyboardOpen = store.keyboardOpen;
    let prevOpenForModality = store.open;
    this.inputFocusVisible = prevKeyboardOpen;
    this.keyboardModality = prevKeyboardOpen;

    $effect.pre(() => {
      const kb = this.store.keyboardOpen;
      const open = this.store.open;
      if (kb !== prevKeyboardOpen) {
        prevKeyboardOpen = kb;
        this.inputFocusVisible = kb;
        this.keyboardModality = kb;
      }
      if (open !== prevOpenForModality) {
        prevOpenForModality = open;
        if (open) {
          this.keyboardModality = kb;
          this.queryChanged = false;
        }
      }
    });

    // Sync `navigateFromSelected` into the select store.
    $effect.pre(() => {
      this.store.navigateFromSelected = this.valueState.current === '' && !this.queryChanged;
    });

    // Reset keyboardOpen when closed, including after an ignored controlled keyboard open.
    $effect.pre(() => {
      if (!this.store.open) {
        this.store.keyboardOpen = false;
      }
    });

    $effect.pre(() => {
      const open = this.store.open;
      const kb = this.store.keyboardOpen;
      if (open || !kb) {
        this.keyboardResetTimeout.clear();
        return;
      }
      this.keyboardResetTimeout.start(0, () => {
        if (!this.store.open) {
          this.store.keyboardOpen = false;
        }
      });
    });

    // Close-query retention: retain displayed query and filtered items while the popup closes,
    // and clear the committed value once it has unmounted (or when a reopen interrupts the exit).
    $effect.pre(() => {
      const open = this.store.open;
      const mounted = this.store.mounted;
      const currentValue = this.valueState.current;
      const wasOpen = this.previousOpen;
      this.previousOpen = open;

      if (wasOpen && !open && currentValue !== '') {
        this.pendingReset = true;
        this.closeQuery = currentValue;
      } else if ((open || !mounted) && this.closeQuery !== null) {
        this.closeQuery = null;
        this.settlePendingReset();
      }
    });

    $effect.pre(() => () => {
      this.keyboardResetTimeout.clear();
      if (this.pendingReset) {
        this.settlePendingReset();
      }
    });

    // Main reactive filtering & autoHighlight effect
    $effect.pre(() => {
      const open = this.store.open;
      const mounted = this.store.mounted;
      const queryOverride = !open && this.closeQuery !== null ? this.closeQuery : undefined;
      const filterQuery = this.filterQuery;
      const matchItem = this.matchItem;
      const autoHighlightEnabled = this.autoHighlightEnabled;
      // Subscribe to registry changes
      void this.registryVersion;
      const itemCount = this.registeredItems.size;

      // When fully unmounted, clear visibleItemIds so closed-trigger typeahead sees every item
      if (!mounted) {
        untrack(() => {
          this.visibleItemIds = null;
          this.lastFilterQuery = null;
          this.pendingAutoHighlight = false;
        });
        return;
      }

      if (!open && queryOverride === undefined) {
        return;
      }

      untrack(() => {
        const queryChanged = this.lastFilterQuery !== null && this.lastFilterQuery !== filterQuery;
        this.lastFilterQuery = filterQuery;

        if (matchItem === null) {
          this.visibleItemIds = null;
          if (autoHighlightEnabled && itemCount > 0) {
            if (
              (queryChanged || this.store.highlightedElement == null) &&
              (queryChanged || this.store.peekOpenHighlightFallback() == null)
            ) {
              this.highlightFirstVisible();
            }
          } else if (filterQuery === '' && queryChanged) {
            this.store.setHighlightedElement(null, false, false, REASONS.none);
          }
          return;
        }

        const currentIds = this.visibleItemIds;
        if (currentIds === null && itemCount === 0) {
          return;
        }

        const nextIds = new Set<symbol>();
        let hasNewMatch = currentIds === null;
        for (const [id, reg] of this.registeredItems) {
          const text = reg.getText();
          if (text != null && matchItem(text, filterQuery)) {
            nextIds.add(id);
            hasNewMatch ||= !currentIds?.has(id);
          }
        }

        if (hasNewMatch || currentIds?.size !== nextIds.size) {
          this.visibleItemIds = nextIds;
          if (autoHighlightEnabled && nextIds.size > 0) {
            // Defer highlighting until filtered-out DOM items finish unmounting so the
            // highlight index and onItemHighlighted report the settled first match.
            this.pendingAutoHighlight = true;
          } else if (currentIds !== null || queryChanged) {
            this.pendingAutoHighlight = false;
            this.store.setHighlightedElement(null, false, false, REASONS.none);
          }
        } else if (autoHighlightEnabled && queryChanged && nextIds.size > 0) {
          this.highlightFirstVisible();
        }
      });
    });

    // Resolve any pending auto-highlight once filtered DOM items finish mounting/updating
    $effect(() => {
      void this.store.itemsVersion;
      const open = this.store.open;
      const autoEnabled = this.autoHighlightEnabled;
      if (!open) return;

      untrack(() => {
        if (this.pendingAutoHighlight) {
          const connected = this.store.getConnectedItems();
          const items = this.getMatchingConnectedItems();
          // Wait until filtered-out DOM items have finished unmounting so the highlighted item
          // sits at its final settled index (0) and `onItemHighlighted` reports once.
          if (items.length > 0 && connected.length === items.length) {
            this.pendingAutoHighlight = false;
            const first = items[0]!;
            if (this.store.highlightedElement !== first) {
              this.store.setHighlightedElement(first, false, false, REASONS.none);
            } else {
              this.store.syncHighlight();
            }
          }
        } else if (
          autoEnabled &&
          this.store.highlightedElement == null &&
          this.store.peekOpenHighlightFallback() == null
        ) {
          const connected = this.store.getConnectedItems();
          const items = this.getMatchingConnectedItems();
          if (items.length > 0 && connected.length === items.length) {
            this.store.setHighlightedElement(items[0]!, false, false, REASONS.none);
          }
        }
      });
    });

    // Restore highlight on a toggled item in multiple mode once the query clears.
    // Runs on the commit of the toggle; if a controlled query ignored the clear, drops the item.
    $effect(() => {
      void this.toggledSeq;
      const activeQuery = this.activeQuery;
      const toggled = this.toggledItem;
      if (toggled === null) {
        return;
      }
      this.toggledItem = null;
      if (activeQuery !== '') {
        return;
      }
      queueMicrotask(() => {
        if (!this.store.open) {
          return;
        }
        const items = this.store.getConnectedItems();
        const index = findItemIndex(
          items.map((i) => i.getValue()),
          toggled.value,
          this.store.getComparer(),
        );
        if (index !== -1) {
          this.store.setHighlightedElement(items[index]!.element, false, true, REASONS.none);
        }
      });
    });

    this.startItemsChangeTracking();
  }

  private startItemsChangeTracking(): void {
    $effect(() => {
      void this.store.itemsVersion;
      const open = this.store.open;
      if (!open) {
        this.previousItems = null;
        return;
      }
      untrack(() => {
        const nextItems = this.store.getConnectedItems().map((entry) => entry.element);
        if (this.previousItems === null) {
          if (nextItems.length > 0) {
            this.previousItems = nextItems;
          }
          return;
        }
        const changed =
          this.previousItems.length !== nextItems.length ||
          nextItems.some((el, idx) => el !== this.previousItems![idx]);
        if (changed) {
          this.handleItemsListChange(this.previousItems, nextItems);
        }
        this.previousItems = nextItems;
      });
    });
  }

  get value(): string {
    return this.valueState.current;
  }

  get displayedValue(): string {
    return !this.store.open && this.closeQuery !== null ? this.closeQuery : this.valueState.current;
  }

  /**
   * Query active for filtering. Empty while fully unmounted so a kept controlled query never
   * filters out items needed by closed-trigger typeahead.
   */
  get activeQuery(): string {
    return this.store.mounted ? this.displayedValue : '';
  }

  get filterQuery(): string {
    return this.activeQuery.trim();
  }

  get autoHighlight(): boolean | 'always' {
    return this.provider.autoHighlight;
  }

  get autoHighlightEnabled(): boolean {
    return (
      this.store.open &&
      (this.autoHighlight === 'always' || (this.autoHighlight === true && this.filterQuery !== ''))
    );
  }

  get matchItem(): ((text: string, query: string) => boolean) | null {
    const q = this.filterQuery;
    if (q === '' || this.provider.filter === null) {
      return null;
    }
    if (this.provider.filter) {
      return this.provider.filter;
    }
    return getFilter({ locale: this.provider.locale }).contains;
  }

  get listId(): string | undefined {
    const resolved = this.renderedListId !== undefined ? this.renderedListId : this.defaultListId;
    return resolved || undefined;
  }

  get isEmpty(): boolean {
    return this.visibleItemIds === null
      ? this.registeredItemCount === 0
      : this.visibleItemIds.size === 0;
  }

  isItemVisible(id: symbol): boolean {
    return this.visibleItemIds === null || this.visibleItemIds.has(id);
  }

  setRenderedListId(id: string | undefined): void {
    untrack(() => {
      this.renderedListId = id;
    });
  }

  setFocusOwner(node: HTMLElement | null): void {
    untrack(() => {
      this.focusOwner = node;
    });
  }

  setInputFocusVisible(visible: boolean): void {
    this.inputFocusVisible = visible;
  }

  setKeyboardModality(kb: boolean): void {
    this.keyboardModality = kb;
  }

  setValue(nextValue: string, eventDetails: SelectFilterProviderChangeEventDetails): void {
    this.provider.onValueChange?.(nextValue, eventDetails);
    if (eventDetails.isCanceled) {
      return;
    }
    this.valueState.set(nextValue);
    // A reopen during the exit settles the pending close reset, which is no query change.
    if (eventDetails.reason !== REASONS.popupClose) {
      this.queryChanged = true;
    }
    if (!this.autoHighlight) {
      this.store.setHighlightedElement(null, false, false, REASONS.none);
    }
  }

  registerItem(id: symbol, registration: SelectFilterItemRegistration): () => void {
    untrack(() => {
      this.registeredItems.set(id, registration);
      this.registeredItemCount = this.registeredItems.size;
      this.registryVersion += 1;
    });
    return () => {
      untrack(() => {
        if (this.registeredItems.delete(id)) {
          this.registeredItemCount = this.registeredItems.size;
          this.registryVersion += 1;
        }
      });
    };
  }

  bindItemElement(id: symbol, node: HTMLElement): () => void {
    this.elementToFilterId.set(node, id);
    return () => {
      if (this.elementToFilterId.get(node) === id) {
        this.elementToFilterId.delete(node);
      }
    };
  }

  private getMatchingConnectedItems(): HTMLElement[] {
    const visibleIds = this.visibleItemIds;
    const connected = this.store.getConnectedItems();
    if (visibleIds === null) {
      return connected.map((entry) => entry.element);
    }
    const result: HTMLElement[] = [];
    for (const entry of connected) {
      const id = this.elementToFilterId.get(entry.element);
      if (id === undefined || visibleIds.has(id)) {
        result.push(entry.element);
      }
    }
    return result;
  }

  notifyItemTextChanged(): void {
    untrack(() => {
      this.registryVersion += 1;
    });
  }

  handleItemsListChange(
    previousItems: readonly HTMLElement[],
    nextItems: readonly HTMLElement[],
  ): void {
    const activeEl = this.store.highlightedElement;
    if (activeEl != null) {
      const prevIdx = previousItems.indexOf(activeEl);
      if (prevIdx !== -1 && nextItems[prevIdx] === activeEl) {
        return;
      }
    }

    if (this.autoHighlightEnabled && nextItems.length > 0) {
      this.store.setHighlightedElement(nextItems[0]!, false, false, REASONS.none);
    } else if (activeEl != null) {
      this.store.setHighlightedElement(null, false, false, REASONS.none);
    }
  }

  private settlePendingReset(): void {
    this.pendingReset = false;
    if (this.valueState.current !== '') {
      this.setValue('', createChangeEventDetails(REASONS.popupClose));
    }
  }

  private highlightFirstVisible(): void {
    const items = this.getMatchingConnectedItems();
    if (items.length > 0) {
      this.pendingAutoHighlight = false;
      const first = items[0]!;
      if (this.store.highlightedElement !== first) {
        this.store.setHighlightedElement(first, false, false, REASONS.none);
      }
    } else {
      this.pendingAutoHighlight = true;
    }
  }
}

export function setSelectFilterRuntime(runtime: SelectFilterRuntime | null): void {
  setContext(SELECT_FILTER_RUNTIME_KEY, runtime);
}

export function useSelectFilterRuntime(optional?: false): SelectFilterRuntime;
export function useSelectFilterRuntime(optional: true): SelectFilterRuntime | null;
export function useSelectFilterRuntime(optional = false): SelectFilterRuntime | null {
  const runtime =
    getContext<SelectFilterRuntime | null | undefined>(SELECT_FILTER_RUNTIME_KEY) ?? null;
  if (!runtime && !optional) {
    throw new Error(
      'Base UI: Filter parts are missing their filter context and cannot access the query or items. ' +
        'Wrap the component root in its filter provider.',
    );
  }
  return runtime;
}

/**
 * Walks up the nested SelectFilterRuntime chain to find the runtime owned by `targetStore`.
 * A plain select nested inside a filterable one gets `null`.
 */
export function useSelectFilterRuntimeForStore(
  targetStore: SelectStore | null,
): SelectFilterRuntime | null {
  if (!targetStore || !targetStore.filterable) {
    return null;
  }
  let runtime =
    getContext<SelectFilterRuntime | null | undefined>(SELECT_FILTER_RUNTIME_KEY) ?? null;
  while (runtime !== null && runtime.store !== targetStore) {
    runtime = runtime.parent;
  }
  return runtime;
}

/**
 * Throws the exact upstream error when a filter-only part (`Input`, `Clear`, `Empty`) is rendered
 * outside a select wrapped in `<Select.FilterProvider>`.
 */
export function assertSelectFilterPart(
  part: string,
  store: SelectStore | null,
): SelectFilterRuntime {
  const runtime = useSelectFilterRuntimeForStore(store);
  if (!runtime) {
    throw new Error(
      `<Select.${part}> must be placed in a select wrapped in <Select.FilterProvider>. ` +
        'It reads the filter query and the matching items from the provider, which a plain ' +
        'select does not have. Wrap the <Select.Root> it belongs to in <Select.FilterProvider>. ' +
        'See https://base-ui.com/react/components/select#filtering',
    );
  }
  return runtime;
}
