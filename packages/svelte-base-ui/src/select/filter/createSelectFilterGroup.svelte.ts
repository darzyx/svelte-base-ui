import { untrack } from 'svelte';
import { SvelteMap } from 'svelte/reactivity';
import {
  setSelectFilterGroupContext,
  useSelectFilterGroupContext,
  useSelectFilterRuntimeForStore,
} from './SelectFilterState.svelte.js';
import type { SelectStore } from '../store/SelectStore.svelte.js';

export interface SelectFilterGroupHandle {
  readonly hidden: boolean;
}

export function createSelectFilterGroup(store: SelectStore | null): SelectFilterGroupHandle {
  const runtime = useSelectFilterRuntimeForStore(store);
  if (!runtime) {
    return {
      get hidden() {
        return false;
      },
    };
  }

  const parentGroupCtx = useSelectFilterGroupContext();
  const groupId = Symbol('select-filter-group');
  const items = new SvelteMap<symbol, boolean>();

  const hidden = $derived.by(() => {
    const visibleIds = runtime.visibleItemIds;
    if (visibleIds === null || items.size === 0) {
      return false;
    }
    for (const [id, retained] of items) {
      if (retained || visibleIds.has(id)) {
        return false;
      }
    }
    return true;
  });

  if (parentGroupCtx) {
    $effect.pre(() => {
      return parentGroupCtx.registerItem(groupId, !hidden);
    });
  }

  setSelectFilterGroupContext({
    registerItem(id: symbol, retained: boolean) {
      untrack(() => {
        items.set(id, retained);
      });
      return () => {
        untrack(() => {
          items.delete(id);
        });
      };
    },
  });

  return {
    get hidden() {
      return hidden;
    },
  };
}
