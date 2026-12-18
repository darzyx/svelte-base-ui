<script lang="ts">
  import { setSelectFilterProviderContext } from '../filter/SelectFilterState.svelte.js';
  import type { SelectFilterProviderProps } from '../types.js';

  let {
    value = $bindable<string | undefined>(),
    defaultValue = '',
    onValueChange,
    filter,
    autoHighlight = false,
    locale,
    children,
  }: SelectFilterProviderProps = $props();

  setSelectFilterProviderContext({
    get value() {
      return value;
    },
    get defaultValue() {
      return defaultValue;
    },
    get onValueChange() {
      return onValueChange;
    },
    get filter() {
      return filter;
    },
    get autoHighlight() {
      return autoHighlight;
    },
    get locale() {
      return locale;
    },
    writeValue(next: string) {
      value = next;
    },
  });
</script>

{@render children?.()}
