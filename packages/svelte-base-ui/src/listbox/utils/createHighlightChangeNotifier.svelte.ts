import { createGenericEventDetails } from '../../internals/createBaseUIEventDetails.js';
import { REASONS } from '../../internals/reasons.js';
import { getHighlightedIndex } from '../store.svelte.js';
import type { ListboxStore } from '../store.svelte.js';
import type { ListboxRootHighlightEventDetails } from '../types.js';

/**
 * Calls `onItemHighlighted` when the highlighted item changes.
 *
 * Resolves the highlighted item's value and derives the reason from the event recorded by the store.
 */
export function createHighlightChangeNotifier<Value>(params: {
  store: ListboxStore;
  getOnItemHighlighted: () =>
    | ((
        highlightedValue: Value | undefined,
        eventDetails: ListboxRootHighlightEventDetails,
      ) => void)
    | undefined;
}): void {
  const { store, getOnItemHighlighted } = params;

  function notify(index: number, value: Value | undefined): void {
    const onItemHighlighted = getOnItemHighlighted();
    if (!onItemHighlighted) {
      return;
    }
    const event = store.context.highlightEvent;
    const reason = event?.type === 'keydown' ? REASONS.keyboard : REASONS.none;
    onItemHighlighted(
      value,
      createGenericEventDetails(reason, event as KeyboardEvent | undefined, { index }),
    );
  }

  // Nothing is highlighted at position `-1`, which has no value.
  let lastReported: { index: number; value: Value | undefined } = {
    index: -1,
    value: undefined,
  };

  // `settled` is `false` while rendered items may be registering, when the highlighted position
  // can briefly have no item.
  function report(settled: boolean): void {
    let index = getHighlightedIndex(store.state) ?? -1;
    // The collection can change before focus follows the item to its new index.
    // Wait for registration to settle before reporting a new value at the same index.
    if (!settled && index === lastReported.index) {
      return;
    }
    if (index !== -1 && !store.hasItemAt(index)) {
      if (!settled) {
        return;
      }
      // The tab stop stays on a position after its item is removed, but nothing is highlighted.
      index = -1;
    }
    const value = store.getValueAt(index);
    // The item at a position can change without the position changing, so the value is compared
    // too.
    if (index === lastReported.index && Object.is(value, lastReported.value)) {
      return;
    }
    lastReported = { index, value };
    notify(index, value);
  }

  // Register immediately so mount-time highlights (e.g. from user `$effect.pre` or `$effect`)
  // are tracked even before parent effects run.
  store.context.reportHighlightedItem = () => report(true);
  const unsubscribe = store.subscribeHighlight(() => report(false));

  $effect.pre(() => {
    report(true);
    return () => {
      unsubscribe();
      store.context.reportHighlightedItem = undefined;
    };
  });
}
