import { untrack } from 'svelte';
import { SvelteMap } from 'svelte/reactivity';
import {
  setMenuFilterGroupContext,
  useMenuFilterGroupContext,
  useMenuFilterRuntime,
} from './MenuFilterState.svelte.js';
import type { MenuStore } from '../store/MenuStore.svelte.js';

export interface FilterGroupHandle {
  readonly hidden: boolean;
}

export function createFilterGroup(store: MenuStore<any> | null): FilterGroupHandle {
  const runtime = useMenuFilterRuntime(true);
  if (!runtime || !store || !store.virtualFocus || runtime.store !== store) {
    return {
      get hidden() {
        return false;
      },
    };
  }

  const parentGroupCtx = useMenuFilterGroupContext();
  const groupId = Symbol('menu-filter-group');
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

  setMenuFilterGroupContext({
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
