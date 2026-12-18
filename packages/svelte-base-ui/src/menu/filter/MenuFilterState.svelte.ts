import { getContext, setContext, untrack } from 'svelte';
import { SvelteMap } from 'svelte/reactivity';
import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
import { createControllableState } from '../../internals/createControllableState.svelte.js';
import { getFilter } from '../../internals/filter.js';
import { REASONS } from '../../internals/reasons.js';
import type { MenuStore } from '../store/MenuStore.svelte.js';
import type { MenuFilterProviderChangeEventDetails, MenuFilterProviderOptions } from '../types.js';

const MENU_FILTER_PROVIDER_KEY = Symbol('BaseUIMenuFilterProviderContext');
const MENU_FILTER_RUNTIME_KEY = Symbol('BaseUIMenuFilterRuntimeContext');
const MENU_FILTER_GROUP_KEY = Symbol('BaseUIMenuFilterGroupContext');

export interface MenuFilterProviderContextValue {
  readonly value: string | undefined;
  readonly defaultValue: string;
  readonly onValueChange: MenuFilterProviderOptions['onValueChange'];
  readonly filter: MenuFilterProviderOptions['filter'];
  readonly autoHighlight: boolean | 'always';
  readonly locale: Intl.LocalesArgument | undefined;
  writeValue(next: string): void;
}

export function setMenuFilterProviderContext(value: MenuFilterProviderContextValue | null): void {
  setContext(MENU_FILTER_PROVIDER_KEY, value);
}

export function useMenuFilterProviderContext(): MenuFilterProviderContextValue | null {
  return (
    getContext<MenuFilterProviderContextValue | null | undefined>(MENU_FILTER_PROVIDER_KEY) ?? null
  );
}

export interface FilterItemRegistration {
  getText: () => string | undefined;
}

export interface MenuFilterGroupContextValue {
  registerItem(id: symbol, retained: boolean): () => void;
}

export function setMenuFilterGroupContext(value: MenuFilterGroupContextValue | null): void {
  setContext(MENU_FILTER_GROUP_KEY, value);
}

export function useMenuFilterGroupContext(): MenuFilterGroupContextValue | null {
  return getContext<MenuFilterGroupContextValue | null | undefined>(MENU_FILTER_GROUP_KEY) ?? null;
}

export class MenuFilterRuntime {
  readonly store: MenuStore<any>;
  readonly parent: MenuFilterRuntime | null;
  readonly provider: MenuFilterProviderContextValue;
  readonly defaultListId: string;

  private readonly valueState: ReturnType<typeof createControllableState<string>>;
  private readonly registeredItems = new SvelteMap<symbol, FilterItemRegistration>();
  private readonly elementToFilterId = new WeakMap<HTMLElement, symbol>();
  private registryVersion = $state(0);
  private lastFilterQuery: string | null = null;
  private previousOpen: boolean;
  private pendingReset = false;

  closeQuery = $state<string | null>(null);
  renderedListId = $state<string | undefined>(undefined);
  inputFocusVisible = $state(false);
  keyboardModality = $state(false);
  visibleItemIds = $state.raw<ReadonlySet<symbol> | null>(null);
  registeredItemCount = $state(0);

  constructor(
    store: MenuStore<any>,
    provider: MenuFilterProviderContextValue,
    parent: MenuFilterRuntime | null,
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
      name: 'MenuFilterProvider',
      state: 'value',
    });

    // Sync inputFocusVisible and keyboardModality when keyboardOpen changes, and reset
    // keyboardModality on every open transition (two pointer opens can have keyboard interaction
    // in between).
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
        }
      }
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
        // A reopen that interrupts the exit never unmounts, so it settles the pending reset too.
        this.closeQuery = null;
        this.settlePendingReset();
      }
    });

    $effect.pre(() => () => {
      if (this.pendingReset) {
        this.settlePendingReset();
      }
    });

    // Clear keyboardOpen whenever popup closes (including controlled close bypassing setOpen)
    $effect.pre(() => {
      if (!this.store.open) {
        this.store.keyboardOpen = false;
      }
    });

    // Main reactive filtering & autoHighlight effect
    $effect.pre(() => {
      const open = this.store.open;
      const queryOverride = !open && this.closeQuery !== null ? this.closeQuery : undefined;
      const filterQuery = this.filterQuery;
      const matchItem = this.matchItem;
      const autoHighlightEnabled = this.autoHighlightEnabled;
      // Subscribe to registry changes
      void this.registryVersion;
      const itemCount = this.registeredItems.size;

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
              (queryChanged || this.store.peekOpenHighlightTarget() == null)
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
            // Defer highlighting until DOM items reflect the new visibleItemIds set so we don't
            // report an item that is about to unmount before highlighting the actual first match.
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
          const items = this.getMatchingFocusableItems();
          if (items.length > 0) {
            this.pendingAutoHighlight = false;
            const first = items[0]!;
            if (this.store.highlightedElement !== first) {
              this.store.setHighlightedElement(first, false, false, REASONS.none);
            }
          }
        } else if (
          autoEnabled &&
          this.store.highlightedElement == null &&
          this.store.peekOpenHighlightTarget() == null
        ) {
          const items = this.getMatchingFocusableItems();
          if (items.length > 0) {
            this.store.setHighlightedElement(items[0]!, false, false, REASONS.none);
          }
        }
      });
    });

    this.startItemsChangeTracking();
  }

  private pendingAutoHighlight = false;
  private previousItems: HTMLElement[] | null = null;

  startItemsChangeTracking(): void {
    $effect(() => {
      void this.store.itemsVersion;
      const open = this.store.open;
      if (!open) {
        this.previousItems = null;
        return;
      }
      untrack(() => {
        const nextItems = this.store.getFocusableItems().map((entry) => entry.element);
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

  get filterQuery(): string {
    return this.displayedValue.trim();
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
    this.renderedListId = id;
  }

  setInputFocusVisible(visible: boolean): void {
    this.inputFocusVisible = visible;
  }

  setKeyboardModality(kb: boolean): void {
    this.keyboardModality = kb;
  }

  setValue(nextValue: string, eventDetails: MenuFilterProviderChangeEventDetails): void {
    this.provider.onValueChange?.(nextValue, eventDetails);
    if (!eventDetails.isCanceled) {
      this.valueState.set(nextValue);
      if (!this.autoHighlight) {
        this.store.setHighlightedElement(null, false, false, REASONS.none);
      }
    }
  }

  registerItem(id: symbol, registration: FilterItemRegistration): () => void {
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

  private getMatchingFocusableItems(): HTMLElement[] {
    const visibleIds = this.visibleItemIds;
    const focusable = this.store.getFocusableItems();
    if (visibleIds === null) {
      return focusable.map((entry) => entry.element);
    }
    const result: HTMLElement[] = [];
    for (const entry of focusable) {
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
        // Highlighted item stayed at its exact index (e.g. item appended after it or filtered out).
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
    const items = this.getMatchingFocusableItems();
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

export function setMenuFilterRuntime(runtime: MenuFilterRuntime | null): void {
  setContext(MENU_FILTER_RUNTIME_KEY, runtime);
}

export function useMenuFilterRuntime(optional?: false): MenuFilterRuntime;
export function useMenuFilterRuntime(optional: true): MenuFilterRuntime | null;
export function useMenuFilterRuntime(optional = false): MenuFilterRuntime | null {
  const runtime = getContext<MenuFilterRuntime | null | undefined>(MENU_FILTER_RUNTIME_KEY) ?? null;
  if (!runtime && !optional) {
    throw new Error(
      'Base UI: Filter parts are missing their filter context and cannot access the query or items. ' +
        'Wrap the component root in its filter provider.',
    );
  }
  return runtime;
}

/**
 * Walks up the nested MenuFilterRuntime chain to find the runtime owned by `targetStore`.
 */
export function useFilterRuntimeForStore(
  targetStore: MenuStore<any> | null,
): MenuFilterRuntime | null {
  if (!targetStore) {
    return null;
  }
  let runtime = getContext<MenuFilterRuntime | null | undefined>(MENU_FILTER_RUNTIME_KEY) ?? null;
  while (runtime !== null && runtime.store !== targetStore) {
    runtime = runtime.parent;
  }
  return runtime;
}

/**
 * Throws the exact upstream error when a filter-only part (`Input`, `Clear`, `Empty`) is rendered
 * outside a menu wrapped in `<Menu.FilterProvider>`.
 */
export function assertMenuFilterPart(
  part: string,
  store: MenuStore<any> | null,
): MenuFilterRuntime {
  const runtime = useMenuFilterRuntime(true);
  if (!runtime || !store || !store.virtualFocus || runtime.store !== store) {
    throw new Error(
      `Base UI: <Menu.${part}> must be placed in a menu wrapped in <Menu.FilterProvider>. ` +
        'It reads the filter query and the matching items from the provider, which a plain menu ' +
        'does not have. Wrap the <Menu.Root> or <Menu.SubmenuRoot> it belongs to in ' +
        '<Menu.FilterProvider>. See https://base-ui.com/react/components/menu#filtering',
    );
  }
  return runtime;
}
