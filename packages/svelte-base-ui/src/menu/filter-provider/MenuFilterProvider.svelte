<script lang="ts" generics="Item = any">
  import { untrack } from 'svelte';
  import { SvelteMap } from 'svelte/reactivity';
  import { createControllableState } from '../../internals/createControllableState.svelte.js';
  import { getFilter } from '../../internals/filter.js';
  import { setMenuFilterContext } from '../MenuContext.svelte.js';
  import type { MenuFilterProviderProps } from '../types.js';

  let {
    value = $bindable<string | undefined>(),
    defaultValue = '',
    onValueChange,
    filter: filterProp,
    children,
  }: MenuFilterProviderProps<Item> = $props();

  const queryState = createControllableState<string>({
    prop: () => value,
    onPropWrite: (next) => {
      value = next;
    },
    defaultValue: () => defaultValue,
    name: 'MenuFilterProvider',
    state: 'value',
  });

  const defaultFilter = getFilter();
  const matches = new SvelteMap<string, boolean>();

  const matchCount = $derived.by(() => {
    let count = 0;
    for (const matched of matches.values()) {
      if (matched) count += 1;
    }
    return count;
  });

  setMenuFilterContext({
    get query() {
      return queryState.current;
    },
    get matchCount() {
      return matchCount;
    },
    setQuery(q: string) {
      queryState.set(q);
      onValueChange?.(q);
    },
    matchesLabel(label: string) {
      const q = queryState.current;
      if (!q) return true;
      if (filterProp) {
        return filterProp(label as unknown as Item, q);
      }
      return defaultFilter.contains(label, q);
    },
    registerMatch(id: string, matched: boolean) {
      untrack(() => {
        matches.set(id, matched);
      });
      return () => {
        untrack(() => {
          matches.delete(id);
        });
      };
    },
  });
</script>

{@render children?.()}
