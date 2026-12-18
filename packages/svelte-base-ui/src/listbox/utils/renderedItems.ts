import { isDev } from '../../utils/env.js';
import { error } from '../../utils/log.js';
import { defaultItemEquality } from '../../internals/itemEquality.js';

/** What a rendered item tells the list about itself. */
export interface RenderedItem {
  value: any;
  /** The item's own disabled state, without the root's. */
  disabled: boolean;
  /** The item's `label` prop. Without one, the item is matched by its text when the user types. */
  label: string | undefined;
}

/**
 * The rendered items of a list that has no data for them, by position. A position has no item
 * while its item is still registering.
 */
export class RenderedItems {
  private items: Array<RenderedItem | undefined> = [];

  get size(): number {
    return this.items.length;
  }

  has(index: number): boolean {
    return this.items[index] !== undefined;
  }

  valueAt(index: number): any {
    return this.items[index]?.value;
  }

  indexOf(value: unknown): number {
    return this.findIndex((itemValue) => defaultItemEquality(itemValue, value));
  }

  /** The position of the first item whose value passes a test, or `-1`. */
  findIndex(test: (value: any, index: number) => boolean): number {
    return this.items.findIndex((item, index) => item !== undefined && test(item.value, index));
  }

  getLabel(index: number): string | undefined {
    return this.items[index]?.label;
  }

  isDisabled(index: number): boolean {
    return this.items[index]?.disabled ?? false;
  }

  /** Records the item at a position again after its props changed. */
  set(index: number, item: RenderedItem): void {
    this.items[index] = { value: item.value, disabled: item.disabled, label: item.label };
  }

  /** Replaces every item when items are added, removed or reordered. */
  replaceAll(items: Iterable<RenderedItem & { index: number }>): void {
    this.items = [];
    for (const item of items) {
      this.set(item.index, item);
    }
  }

  /** Check the completed batch so items can swap values without a temporary duplicate. */
  reportDuplicates(): void {
    if (isDev()) {
      const seenValues = new Set<unknown>();
      for (const item of this.items) {
        if (item === undefined) {
          continue;
        }
        if (seenValues.has(item.value)) {
          reportDuplicateValue(item.value);
          break;
        }
        seenValues.add(item.value);
      }
    }
  }
}

function reportDuplicateValue(value: unknown): void {
  error(
    `Two <Listbox.Item> parts have the value ${String(value)}, so selection and ` +
      'keyboard navigation cannot tell them apart. Give each item a unique value.',
  );
}
