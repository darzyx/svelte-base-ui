import { REASONS } from '../../internals/reasons.js';
import { defaultItemEquality } from '../../internals/itemEquality.js';
import type { ListboxStore } from '../store.svelte.js';
import { createItemReference, resolveItemReference } from './itemReference.js';
import type { ItemReference } from './itemReference.js';

/** Which modifiers were held during a press. */
export interface PressModifiers {
  shiftKey?: boolean | undefined;
  /** Ctrl, or Cmd on macOS. */
  ctrlKey?: boolean | undefined;
}

/** What caused a selection change. */
export type SelectionReason = typeof REASONS.itemPress | typeof REASONS.listNavigation;

export interface SelectedValueSet {
  has(itemValue: unknown): boolean;
}

const selectedValueSets = new WeakMap<readonly any[], SelectedValueSet>();

function createValueSet(values: readonly any[]): SelectedValueSet {
  const set = new Set<unknown>(values);
  let objectValues: unknown[] | undefined;
  for (let i = 0; i < values.length; i += 1) {
    const value = values[i];
    if (value !== null && typeof value === 'object') {
      if (!objectValues) {
        objectValues = [];
      }
      objectValues.push(value);
    }
  }
  if (!objectValues) {
    return set;
  }
  const objs = objectValues;
  return {
    has(itemValue: unknown): boolean {
      if (set.has(itemValue)) {
        return true;
      }
      if (itemValue !== null && typeof itemValue === 'object') {
        for (let i = 0; i < objs.length; i += 1) {
          if (defaultItemEquality(itemValue, objs[i])) {
            return true;
          }
        }
      }
      return false;
    },
  };
}

/**
 * The selected values as a `$state`-proxy-safe set, built once per `value` array,
 * so checking whether an item is selected is O(1) for primitives/references and
 * proxy-safe for plain objects.
 */
export function getSelectedValueSet(value: readonly any[]): SelectedValueSet {
  let set = selectedValueSets.get(value);
  if (!set) {
    set = createValueSet(value);
    selectedValueSets.set(value, set);
  }
  return set;
}

type SelectionEvent = MouseEvent | KeyboardEvent;

interface KeyboardRange {
  anchorIndex: number;
  previousRange: any[] | null;
}

/**
 * The selection gestures of a list of options, as the APG listbox pattern describes them. Turns
 * presses and keyboard commands into the next selected values, and remembers the item that
 * Shift+press extends a range from.
 */
export class ListSelection {
  private readonly store: ListboxStore;

  /** The last pressed or selected item, which Shift+press extends a range from. */
  private pressAnchor: ItemReference | null = null;

  /** The item that had focus when `pressAnchor` was last set or kept. */
  private anchorFocus: ItemReference | null = null;

  /** Enabled values in the last range. Filtering or reordering can change what's between its endpoints. */
  private activeRange: any[] | null = null;

  constructor(store: ListboxStore) {
    this.store = store;
  }

  /** A click, tap, or Enter/Space on an item. */
  press(index: number, modifiers: PressModifiers, event: SelectionEvent): void {
    const { shiftKey = false, ctrlKey = false } = modifiers;
    const { store } = this;
    const { multiple, value } = store.state;

    let nextValue: any[];
    let nextAnchor = index;
    let nextRange: any[] | null = null;
    if (shiftKey && multiple) {
      // Before the first press, extend from the item that receives focus on Tab.
      const anchor = this.resolveAnchor(this.pressAnchor);
      nextAnchor = anchor ?? store.getTabStopIndex();
      const range = enabledValuesBetween(store, nextAnchor, index);
      if (ctrlKey) {
        // Ctrl+Shift+click only adds to the selection.
        nextValue = addRange(value, range);
      } else {
        nextRange = range;
        nextValue = resizeRange(store, anchor === null ? null : this.activeRange, range);
      }
      // A press that changes nothing mustn't start or reset the active range.
      if (nextValue === value) {
        return;
      }
    } else if (multiple === true || (multiple === 'opt-in' && ctrlKey)) {
      // `multiple` toggles on every press; opt-in mode toggles with Ctrl/Cmd.
      nextValue = toggle(value, store, index);
    } else {
      nextValue = select(value, store, index);
    }

    // A rejected change leaves the anchor where it was, with the selection it belongs to.
    if (this.store.commitSelection(nextValue, REASONS.itemPress, event).isCanceled) {
      return;
    }

    this.pressAnchor = this.createAnchor(nextAnchor);
    this.anchorFocus = this.createAnchor(index);
    this.activeRange = nextRange;
  }

  /** Remembers the item at a position as an anchor. */
  private createAnchor(index: number): ItemReference {
    return createItemReference(this.store, index);
  }

  /** Where an anchor's item is now, or `null` when there's no anchor or its item is gone. */
  private resolveAnchor(anchor: ItemReference | null): number | null {
    if (anchor === null) {
      return null;
    }
    const index = resolveItemReference(this.store, anchor);
    return index === -1 ? null : index;
  }

  /**
   * Where a range extended from the focused item starts: the anchor while focus is still on the
   * item that set or kept it, so Shift+Arrow continues a range, and the focused item once focus
   * has moved another way, such as by typing.
   */
  getKeyboardRange(focusedIndex: number): KeyboardRange {
    const pressIndex = this.resolveAnchor(this.pressAnchor);
    const continuing = pressIndex !== null && this.resolveAnchor(this.anchorFocus) === focusedIndex;
    return {
      anchorIndex: continuing ? pressIndex : focusedIndex,
      previousRange: continuing ? this.activeRange : null,
    };
  }

  /** Moving focus ends Shift+Arrow continuation but keeps the anchor for Shift+press. */
  endKeyboardRange(): void {
    this.anchorFocus = null;
  }

  /** Moves the selection with keyboard focus, clearing it when focus lands on a disabled item. */
  moveTo(index: number, event: SelectionEvent) {
    const { store } = this;
    let nextValue: any[];
    if (store.isItemDisabled(index)) {
      // The root tracks an empty single selection as [null].
      nextValue = store.state.multiple ? [] : [null];
    } else {
      nextValue = select(store.state.value, store, index);
    }
    const details = store.commitSelection(nextValue, REASONS.listNavigation, event);
    if (!details.isCanceled) {
      this.pressAnchor = this.createAnchor(index);
      this.anchorFocus = this.pressAnchor;
      this.activeRange = null;
    }
    return details;
  }

  /** Extends the keyboard range, keeping its anchor for Shift+press. */
  extendTo(index: number, range: KeyboardRange, event: SelectionEvent): void {
    const { store } = this;
    const { anchorIndex, previousRange } = range;
    const nextRange = enabledValuesBetween(store, anchorIndex, index);
    const nextValue = resizeRange(store, previousRange, nextRange);
    if (store.commitSelection(nextValue, REASONS.listNavigation, event).isCanceled) {
      return;
    }
    this.pressAnchor = this.createAnchor(anchorIndex);
    this.anchorFocus = this.createAnchor(index);
    this.activeRange = nextRange;
  }

  /** Adds a range to the selection. `anchorIndex` is where the next Shift+press extends from. */
  selectRange(from: number, to: number, anchorIndex: number, event: SelectionEvent): void {
    const { store } = this;
    if (
      store.commitSelection(
        addRange(store.state.value, enabledValuesBetween(store, from, to)),
        REASONS.listNavigation,
        event,
      ).isCanceled
    ) {
      return;
    }
    this.pressAnchor = this.createAnchor(anchorIndex);
    this.anchorFocus = this.createAnchor(anchorIndex);
    this.activeRange = null;
  }

  /** Disabled items keep their state: the selected ones stay selected, and the others aren't. */
  selectAll(event: SelectionEvent): void {
    const { store } = this;
    const selected = getSelectedValueSet(store.state.value);
    const count = store.getCount();
    const nextValue: any[] = [];
    for (let i = 0; i < count; i += 1) {
      const itemValue = store.getValueAt(i);
      if (itemValue !== undefined && (!store.isItemDisabled(i) || selected.has(itemValue))) {
        nextValue.push(itemValue);
      }
    }
    if (!this.store.commitSelection(nextValue, REASONS.listNavigation, event).isCanceled) {
      this.activeRange = null;
    }
  }
}

/** The value of an item that can be selected, or `undefined` when it's disabled or missing. */
function enabledValueAt(store: ListboxStore, index: number): any {
  const itemValue = store.getValueAt(index);
  return itemValue === undefined || store.isItemDisabled(index) ? undefined : itemValue;
}

/** The values of the items between two positions that can be selected. */
function enabledValuesBetween(store: ListboxStore, from: number, to: number): any[] {
  const values: any[] = [];
  const end = Math.max(from, to);
  for (let i = Math.min(from, to); i <= end; i += 1) {
    const itemValue = enabledValueAt(store, i);
    if (itemValue !== undefined) {
      values.push(itemValue);
    }
  }
  return values;
}

/**
 * Replaces the selection with `values`, which are never disabled. With multiple selection, the
 * selected disabled items stay selected, since users can't deselect them.
 */
function replaceWith(currentValue: any[], store: ListboxStore, values: any[]): any[] {
  if (store.state.multiple === false || currentValue.length === 0) {
    return values;
  }
  // Looking each selected value up would scan the items every time, so they're walked once.
  const disabledValues: any[] = [];
  const count = store.getCount();
  for (let i = 0; i < count; i += 1) {
    if (store.isItemDisabled(i)) {
      disabledValues.push(store.getValueAt(i));
    }
  }
  if (disabledValues.length === 0) {
    return values;
  }
  const disabledSet = createValueSet(disabledValues);
  const selectedDisabled = currentValue.filter((value) => disabledSet.has(value));
  return selectedDisabled.length === 0 ? values : [...values, ...selectedDisabled];
}

/** Makes an item the selection. Nothing changes when it can't be selected. */
function select(currentValue: any[], store: ListboxStore, index: number): any[] {
  const itemValue = enabledValueAt(store, index);
  return itemValue === undefined ? currentValue : replaceWith(currentValue, store, [itemValue]);
}

function toggle(currentValue: any[], store: ListboxStore, index: number): any[] {
  const itemValue = enabledValueAt(store, index);
  if (itemValue === undefined) {
    return currentValue;
  }
  const nextValue = currentValue.filter((v) => !defaultItemEquality(v, itemValue));
  return nextValue.length === currentValue.length ? [...currentValue, itemValue] : nextValue;
}

/** Shift+click and Shift+Arrow deselect every enabled item that leaves the range. */
function resizeRange(store: ListboxStore, previousRange: any[] | null, range: any[]): any[] {
  const { value } = store.state;
  if (!previousRange) {
    return addRange(value, range);
  }

  const nextRangeSet = createValueSet(range);
  const leavingValues = previousRange.filter((item) => !nextRangeSet.has(item));
  if (leavingValues.length === 0) {
    return addRange(value, range);
  }
  const leaving = createValueSet(leavingValues);

  // Keep filtered-out and disabled selections. Looking up each value separately would
  // scan the rendered items once per value.
  const removedValues: any[] = [];
  const count = store.getCount();
  for (let i = 0; i < count && removedValues.length < leavingValues.length; i += 1) {
    const item = enabledValueAt(store, i);
    if (item !== undefined && leaving.has(item)) {
      removedValues.push(item);
    }
  }
  if (removedValues.length === 0) {
    return addRange(value, range);
  }
  const removed = createValueSet(removedValues);
  const retained = value.filter((item) => !removed.has(item));
  return addRange(retained, range);
}

function addRange(currentValue: any[], range: any[]): any[] {
  const selected = getSelectedValueSet(currentValue);
  const added = range.filter((value) => !selected.has(value));
  return added.length === 0 ? currentValue : [...currentValue, ...added];
}
