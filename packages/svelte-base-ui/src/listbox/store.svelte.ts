import { createChangeEventDetails } from '../internals/createBaseUIEventDetails.js';
import { isDev } from '../utils/env.js';
import { IndexTracker } from './utils/indexTracker.svelte.js';
import { ListFocus } from './utils/listFocus.js';
import type { ListKeyCommand } from './utils/listKeyCommand.js';
import { ListSelection, getSelectedValueSet } from './utils/listSelection.js';
import type { PressModifiers, SelectionReason } from './utils/listSelection.js';
import { RenderedItems } from './utils/renderedItems.js';
import type { RenderedItem } from './utils/renderedItems.js';
import { resolveItemReference } from './utils/itemReference.js';
import type { ListboxRootChangeEventDetails } from './types.js';

export type ListboxState = {
  id: string | undefined;
  labelId: string | undefined;
  /** `'opt-in'` when pressing an item without a modifier replaces the selection. */
  multiple: boolean | 'opt-in';
  activateOnFocus: boolean;

  /** The selected values. An array even when `multiple` is `false`. */
  value: any[];

  /** The item that holds the tab stop. It stays set when focus leaves the list. */
  activeIndex: number | null;
  /** Whether an item has focus. Only then is the active item highlighted. */
  itemFocused: boolean;
  listElement: HTMLElement | null;

  orientation: 'vertical' | 'horizontal';

  disabled: boolean;
};

/** The part of the state that the root owns and keeps in sync with its props. */
export type ListboxRootStateInput = Pick<
  ListboxState,
  'id' | 'multiple' | 'activateOnFocus' | 'value' | 'orientation' | 'disabled'
>;

export type ListboxStoreContext = {
  /** Whether a pointer press is passing focus from the list to an item. */
  pointerPressed: boolean;
  setValue: (nextValue: any[], eventDetails: ListboxRootChangeEventDetails) => void;
  /** The event that caused the current `activeIndex` update, read by `onItemHighlighted`. */
  highlightEvent: Event | undefined;
  /**
   * Reports the highlighted item to `onItemHighlighted` when it changed. Called once the rendered
   * items have registered, which a report made while they change waits for.
   */
  reportHighlightedItem: (() => void) | undefined;
  /** Schedules a single list flush when item props change independently of the list. */
  requestItemSync: () => void;
  /** Runs list-level keydown cleanup after an item handles a key with `preventBaseUIHandler()`. */
  finishPreventedKeyDown: () => void;
  /** The rendered items' elements, by position. */
  elementsRef: { current: Array<HTMLElement | null> };
};

export function getHighlightedIndex(state: Readonly<ListboxState>): number | null {
  return state.itemFocused && !state.disabled ? state.activeIndex : null;
}

export class ListboxStore {
  private _id = $state<string | undefined>(undefined);
  private _labelId = $state<string | undefined>(undefined);
  private _multiple = $state<boolean | 'opt-in'>(false);
  private _activateOnFocus = $state<boolean>(false);
  private _value = $state.raw<any[]>([]);
  private _orientation = $state<'vertical' | 'horizontal'>('vertical');
  private _disabled = $state<boolean>(false);
  private _listElement = $state.raw<HTMLElement | null>(null);

  private _activeIndex: number | null = null;
  private _itemFocused = false;

  /** O(1) per-index reactive slot trackers for roving tabindex and highlight state. */
  private activeTracker = new IndexTracker();
  private highlightTracker = new IndexTracker();

  /** Reactive proxy-safe selected set derived from `_value`. */
  private _selectedValueSet = $derived(getSelectedValueSet(this._value));

  private highlightListeners = new Set<() => void>();

  readonly context: ListboxStoreContext = createInitialContext();

  readonly state: Readonly<ListboxState>;

  /** The value, disabled state and label of each item, by position. */
  private rendered = new RenderedItems();

  /** The selection gestures. They commit the next selected values through `commitSelection`. */
  private selection: ListSelection;

  /** Moves focus to items, and keeps it in the list when the focused item stops rendering. */
  private focus: ListFocus<Event>;

  private itemsDirty = false;

  constructor(rootState: ListboxRootStateInput) {
    this._id = rootState.id;
    this._multiple = rootState.multiple;
    this._activateOnFocus = rootState.activateOnFocus;
    this._value = rootState.value;
    this._orientation = rootState.orientation;
    this._disabled = rootState.disabled;

    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const self = this;
    this.state = {
      get id() {
        return self._id;
      },
      get labelId() {
        return self._labelId;
      },
      get multiple() {
        return self._multiple;
      },
      get activateOnFocus() {
        return self._activateOnFocus;
      },
      get value() {
        return self._value;
      },
      get activeIndex() {
        return self._activeIndex;
      },
      get itemFocused() {
        return self._itemFocused;
      },
      get listElement() {
        return self._listElement;
      },
      get orientation() {
        return self._orientation;
      },
      get disabled() {
        return self._disabled;
      },
    };

    this.selection = new ListSelection(this);
    this.focus = new ListFocus<Event>(this);
  }

  get id(): string | undefined {
    return this._id;
  }

  get labelId(): string | undefined {
    return this._labelId;
  }

  get multiple(): boolean | 'opt-in' {
    return this._multiple;
  }

  get activateOnFocus(): boolean {
    return this._activateOnFocus;
  }

  get value(): any[] {
    return this._value;
  }

  get orientation(): 'vertical' | 'horizontal' {
    return this._orientation;
  }

  get disabled(): boolean {
    return this._disabled;
  }

  get listElement(): HTMLElement | null {
    return this._listElement;
  }

  /** O(1) reactive active (tab-stop) check for an item at `index`. */
  isActive(index: number): boolean {
    return this.activeTracker.is(index);
  }

  /** O(1) reactive highlight check for an item at `index`. */
  isHighlighted(index: number): boolean {
    return this.highlightTracker.is(index);
  }

  /** Proxy-safe reactive selection check for an item with `itemValue`. */
  isSelected(itemValue: any): boolean {
    return this._selectedValueSet.has(itemValue);
  }

  setLabelId(id: string | undefined): void {
    this._labelId = id;
  }

  setListElement(element: HTMLElement | null): void {
    this._listElement = element;
  }

  syncRootState(next: ListboxRootStateInput): void {
    const disabledChanged = this._disabled !== next.disabled;
    this._id = next.id;
    this._multiple = next.multiple;
    this._activateOnFocus = next.activateOnFocus;
    this._value = next.value;
    this._orientation = next.orientation;
    this._disabled = next.disabled;
    if (disabledChanged) {
      this.syncTrackers();
      this.notifyHighlightListeners();
    }
  }

  subscribeHighlight(listener: () => void): () => void {
    this.highlightListeners.add(listener);
    return () => {
      this.highlightListeners.delete(listener);
    };
  }

  private syncTrackers(): void {
    this.activeTracker.set(this._activeIndex);
    this.highlightTracker.set(this._itemFocused && !this._disabled ? this._activeIndex : null);
  }

  private notifyHighlightListeners(): void {
    this.highlightListeners.forEach((listener) => listener());
  }

  /**
   * Passes the next selected values to the root, even when they're the same as the current ones.
   */
  commitSelection(
    nextValue: any[],
    reason: SelectionReason,
    event: MouseEvent | KeyboardEvent,
  ): ListboxRootChangeEventDetails {
    const details = createChangeEventDetails(reason, event as KeyboardEvent);
    this.context.setValue(nextValue, details);
    return details;
  }

  /**
   * The item that receives focus when the list does: the first selected item, or the first item
   * that isn't disabled when nothing is selected, as the APG listbox pattern describes.
   */
  getTabStopIndex(): number {
    const value = this._value;
    let tabStopIndex = -1;
    if (value.length > 0) {
      const selectedValues = getSelectedValueSet(value);
      tabStopIndex = this.rendered.findIndex((itemValue) => selectedValues.has(itemValue));
    }
    if (tabStopIndex !== -1) {
      return tabStopIndex;
    }
    const count = this.getCount();
    for (let index = 0; index < count; index += 1) {
      // A position without an item isn't one that can hold the tab stop.
      if (this.hasItemAt(index) && !this.rendered.isDisabled(index)) {
        return index;
      }
    }
    return 0;
  }

  /** Record props immediately for typeahead, but recalculate the tab stop only once per commit. */
  itemPropsChanged(index: number, item: RenderedItem, affectsTabStop: boolean): void {
    this.rendered.set(index, item);
    if (affectsTabStop && !this.itemsDirty) {
      this.itemsDirty = true;
      this.context.requestItemSync();
    }
  }

  flushItemChanges(): void {
    if (this.itemsDirty) {
      this.syncRenderedItems();
    }
  }

  /**
   * Moves the tab stop without changing whether an item has focus, and records the event that
   * caused it, so `onItemHighlighted` can report the reason.
   */
  setActiveIndex(index: number | null, event?: Event): void {
    this.updateFocusState({ activeIndex: index }, event);
  }

  /** Whether the item at a position is disabled, by the root or on its own. */
  isItemDisabled(index: number): boolean {
    return this._disabled || this.rendered.isDisabled(index);
  }

  /** A press on an item, from a pointer or the keyboard. A disabled item ignores it. */
  pressItem(index: number, modifiers: PressModifiers, event: MouseEvent | KeyboardEvent): void {
    if (!this.isItemDisabled(index)) {
      this.selection.press(index, modifiers, event);
    }
  }

  /** The value of the item at a position. */
  getValueAt(index: number): any {
    return this.rendered.valueAt(index);
  }

  /** Whether there's an item at a position. */
  hasItemAt(index: number): boolean {
    return this.rendered.has(index);
  }

  /** How many items the list has. */
  getCount(): number {
    return this.rendered.size;
  }

  /**
   * The label of the item at a position, used by typeahead: the item's `label`, or else its
   * current text, which changes as the item renders other content.
   */
  getLabelAt(index: number): string | null {
    return this.rendered.getLabel(index) ?? getItemText(this.context.elementsRef.current[index]);
  }

  /**
   * The position of a rendered item, given the position it rendered with.
   */
  private getItemIndex(index: number, value: any): number {
    const resolvedIndex = resolveItemReference(this, { index, value });
    return resolvedIndex === -1 ? index : resolvedIndex;
  }

  /** The position of the item with a value, or `-1`. */
  indexOfValue(value: any): number {
    return this.rendered.indexOf(value);
  }

  /** Whether the list holds focus for an item that stopped rendering. */
  isHoldingFocus(): boolean {
    return this._activeIndex !== null && this.focus.isPending();
  }

  /** Executes a resolved keyboard command, coordinating focus and selection together. */
  runKeyCommand(command: ListKeyCommand, event: KeyboardEvent): void {
    switch (command.type) {
      case 'move':
        if (command.focusOnly) {
          this.focus.moveTo(command.index, event);
        } else {
          this.navigateToItem(command.index, event);
        }
        break;
      case 'extend': {
        // The command extends from the item that has focus, so there is one.
        const range = this.selection.getKeyboardRange(this._activeIndex as number);
        this.focus.moveTo(command.index, event);
        this.selection.extendTo(command.index, range, event);
        break;
      }
      case 'selectRange':
        this.selection.selectRange(command.from, command.to, command.focusIndex, event);
        this.focus.moveTo(command.focusIndex, event);
        break;
      case 'selectAll':
        this.selection.selectAll(event);
        break;
      default:
    }
  }

  /** Moves focus to an item the user navigated to, such as by typing. */
  navigateToItem(index: number, event: KeyboardEvent): ListboxRootChangeEventDetails | undefined {
    if (this.focus.moveTo(index, event) && this._activateOnFocus) {
      return this.selection.moveTo(index, event);
    }
    return undefined;
  }

  /** Passes focus from the list to its tab stop. */
  focusList(): void {
    this.focus.listFocused(this.context.pointerPressed);
  }

  /** Focus left the list. Cancels any pending handoff and updates highlight and tab stop. */
  leaveList(options: { unhighlight: boolean; resetTabStop: boolean }, event: Event): void {
    this.focus.cancel();
    if (options.unhighlight) {
      this.unhighlightItem(event);
    }
    if (options.resetTabStop) {
      this.setActiveIndex(this.getTabStopIndex(), event);
    }
  }

  /** An item received DOM focus. */
  focusItem(index: number, value: any, event: FocusEvent, element?: HTMLElement | null): void {
    if (element !== undefined) {
      this.focus.setLastFocusedElement(element);
    }
    const focusedIndex = this.focus.getFocusedIndex(this.getItemIndex(index, value));
    this.highlightItem(focusedIndex, event);
    this.focus.itemFocused();
  }

  /** Clears tracked focused element when an item genuinely loses DOM focus. */
  clearLastFocusedElement(element: HTMLElement | null): void {
    this.focus.clearLastFocusedElement(element);
  }

  /** Saves focus state before a `relatedTarget === null` blur in case Blink is detaching the item. */
  recordDetachBlurCandidate(element: HTMLElement | null): void {
    this.focus.recordDetachBlurCandidate(element);
  }

  /**
   * Synchronizes the store with the rendered items and the selection.
   * Called from `CompositeList`'s `onMapChange` (with `map`) and when `value` changes.
   */
  syncRenderedItems(map?: Map<Element, RenderedItem & { index: number }>): void {
    if (map) {
      this.rendered.replaceAll(map.values());
    }
    if (isDev() && (map || this.itemsDirty)) {
      this.rendered.reportDuplicates();
    }
    this.itemsDirty = false;
    this.focus.itemsChanged((element) => map?.get(element)?.index);
    this.context.reportHighlightedItem?.();
  }

  /** An item rendered. It takes focus when the list held it for that item. */
  itemMounted(element: HTMLElement | null, value: any): void {
    this.focus.itemMounted(element, value);
  }

  /** An item is about to stop rendering. Holds focus in the list if it was focused. */
  itemUnmounting(element: HTMLElement | null, value: any): void {
    this.focus.itemUnmounting(element, value);
  }

  /** Highlights the item that has focus or is about to receive it. */
  highlightItem(index: number, event?: Event): void {
    if (index !== this._activeIndex) {
      this.selection.endKeyboardRange();
    }
    this.updateFocusState({ activeIndex: index, itemFocused: true }, event);
  }

  /** Removes the highlight when focus leaves the items. */
  unhighlightItem(event?: Event): void {
    this.updateFocusState({ itemFocused: false }, event);
  }

  /** Updates focus state while `onItemHighlighted` can read the event that caused the change. */
  private updateFocusState(
    values: { activeIndex?: number | null; itemFocused?: boolean },
    event: Event | undefined,
  ): void {
    let changed = false;
    if ('activeIndex' in values && values.activeIndex !== this._activeIndex) {
      this._activeIndex = values.activeIndex ?? null;
      changed = true;
    }
    if ('itemFocused' in values && values.itemFocused !== this._itemFocused) {
      this._itemFocused = Boolean(values.itemFocused);
      changed = true;
    }
    if (!changed) {
      return;
    }
    this.syncTrackers();
    this.context.highlightEvent = event;
    try {
      this.notifyHighlightListeners();
    } finally {
      this.context.highlightEvent = undefined;
    }
  }
}

/**
 * The text of an item as assistive technology reads it: without the content hidden from it, such
 * as a `Listbox.ItemIndicator`.
 */
function getItemText(element: HTMLElement | null | undefined): string | null {
  if (!element) {
    return null;
  }
  const text = element.querySelector('[aria-hidden="true"]')
    ? collectVisibleText(element)
    : (element.textContent ?? '');
  return text.trim();
}

function collectVisibleText(node: Node): string {
  let text = '';
  node.childNodes.forEach((child) => {
    if (child.nodeType === 3) {
      text += child.nodeValue;
    } else if (child.nodeType === 1 && (child as Element).getAttribute('aria-hidden') !== 'true') {
      text += collectVisibleText(child);
    }
  });
  return text;
}

function createInitialContext(): ListboxStoreContext {
  return {
    pointerPressed: false,
    requestItemSync: () => {},
    finishPreventedKeyDown: () => {},
    setValue: () => {},
    highlightEvent: undefined,
    reportHighlightedItem: undefined,
    elementsRef: { current: [] },
  };
}
